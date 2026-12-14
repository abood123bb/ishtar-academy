-- Prevent self-service privilege/status escalation. Trusted service-role operations can still manage roles.
create or replace function public.guard_profile_privileges() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.role() <> 'service_role' and (new.role is distinct from old.role or new.status is distinct from old.status) then
   raise exception 'Role and account status can only be changed by trusted administration';
 end if;
 return new;
end $$;
create trigger profiles_guard_privileges before update on public.profiles for each row execute function public.guard_profile_privileges();

-- Checkout is performed transactionally on the server; clients cannot set totals or stock directly.
create or replace function public.place_store_order(
 p_items jsonb, p_fulfillment_method text default 'pickup', p_address text default null, p_notes text default null
) returns uuid language plpgsql security definer set search_path=public as $$
declare
 v_order_id uuid; v_item jsonb; v_variant public.product_variants%rowtype; v_qty int;
 v_subtotal numeric(12,2):=0; v_line numeric(12,2); v_order_no text;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items)=0 then raise exception 'At least one item is required'; end if;
 if jsonb_array_length(p_items)>30 then raise exception 'Too many line items'; end if;
 for v_item in select * from jsonb_array_elements(p_items) loop
   v_qty := (v_item->>'quantity')::int;
   if v_qty < 1 or v_qty > 20 then raise exception 'Invalid quantity'; end if;
   select * into v_variant from public.product_variants where id=(v_item->>'variant_id')::uuid and is_active for update;
   if not found then raise exception 'Product variant unavailable'; end if;
   if v_variant.stock_qty < v_qty then raise exception 'Insufficient stock for %',v_variant.sku; end if;
   v_line := v_variant.price * v_qty; v_subtotal := v_subtotal + v_line;
 end loop;
 v_order_no := 'ISH-' || upper(substr(encode(gen_random_bytes(6),'hex'),1,10));
 insert into public.orders(profile_id,order_no,status,subtotal,total,fulfillment_method,address,notes)
 values(auth.uid(),v_order_no,'pending',v_subtotal,v_subtotal,p_fulfillment_method,p_address,p_notes) returning id into v_order_id;
 for v_item in select * from jsonb_array_elements(p_items) loop
   v_qty := (v_item->>'quantity')::int;
   select * into v_variant from public.product_variants where id=(v_item->>'variant_id')::uuid and is_active for update;
   if v_variant.stock_qty < v_qty then raise exception 'Insufficient stock'; end if;
   insert into public.order_items(order_id,variant_id,quantity,unit_price,total) values(v_order_id,v_variant.id,v_qty,v_variant.price,v_variant.price*v_qty);
   update public.product_variants set stock_qty=stock_qty-v_qty where id=v_variant.id;
   insert into public.inventory_movements(variant_id,movement_type,quantity,reference,note,created_by)
   values(v_variant.id,'sale',-v_qty,v_order_no,'Store checkout',auth.uid());
 end loop;
 return v_order_id;
end $$;
revoke insert,update,delete on public.orders from anon,authenticated;
revoke insert,update,delete on public.order_items from anon,authenticated;
revoke all on function public.place_store_order(jsonb,text,text,text) from public,anon;
grant execute on function public.place_store_order(jsonb,text,text,text) to authenticated;

-- A payment proof can only be attached to a payment belonging to the uploader or their approved child.
drop policy if exists payment_proofs_insert on public.payment_proofs;
create policy payment_proofs_insert on public.payment_proofs for insert with check(
 uploaded_by=auth.uid() and exists(select 1 from public.payments p where p.id=payment_id and public.can_access_player(p.player_id))
);
