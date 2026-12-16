import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export default function Player3DViewer({ jerseyNumber = "10", kit = "home" }) {
  const hostRef = useRef(null);
  const number = String(jerseyNumber || "10").slice(0, 2);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#05070b");
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 1.45, 6.8);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x343746, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-3, 5, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0x8da7d2, 1.2); rim.position.set(3, 2, -4); scene.add(rim);
    const avatar = new THREE.Group(); scene.add(avatar);
    const skin = new THREE.MeshStandardMaterial({ color: 0xc58f70, roughness: .82 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x211812, roughness: .95 });
    const shirtColor = kit === "away" ? 0xe9e9e5 : kit === "gold" ? 0xb89a48 : 0x182b48;
    const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: .78 });
    const shorts = new THREE.MeshStandardMaterial({ color: kit === "away" ? 0x222831 : 0x111820, roughness: .85 });
    const socks = new THREE.MeshStandardMaterial({ color: 0xe8e8e8 });
    const boots = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: .55 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf2f0e9 });
    const make = (geo, mat, x,y,z, parent=avatar) => { const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m; };
    const sphere=(x,y,z,sx,sy,sz,mat)=>{const m=make(new THREE.SphereGeometry(1,24,18),mat,x,y,z);m.scale.set(sx,sy,sz);return m;};
    // Head and stylized game-like hair silhouette
    sphere(0,2.62,0,.34,.43,.31,skin);
    sphere(0,2.94,-.025,.36,.22,.34,hair);
    for(let n=0;n<9;n++){const a=(n/9)*Math.PI*2;sphere(Math.cos(a)*.27,2.91+Math.sin(a*2)*.055,Math.sin(a)*.22,.105,.11,.105,hair);}
    // Neck and torso
    make(new THREE.CylinderGeometry(.105,.12,.22,16),skin,0,2.22,0);
    const body=make(new THREE.CapsuleGeometry(.39,.72,6,12),shirt,0,1.68,0);body.scale.set(1,.95,.62);
    // Jersey number on front
    const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
    const ctx=canvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.font="bold 112px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(number,128,132);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    const badge=make(new THREE.PlaneGeometry(.32,.38),new THREE.MeshBasicMaterial({map:tex,transparent:true}),0,1.73,.247);badge.position.z=.247;
    // Arms, open and relaxed at the sides
    for(const side of [-1,1]){
      const upper=make(new THREE.CapsuleGeometry(.105,.48,5,10),shirt,side*.49,1.79,0);upper.rotation.z=side*.22;
      const fore=make(new THREE.CapsuleGeometry(.082,.48,5,10),skin,side*.64,1.28,.01);fore.rotation.z=side*-.12;
      sphere(side*.69,.99,.02,.09,.1,.09,skin);
      const leg=make(new THREE.CapsuleGeometry(.14,.58,5,10),shorts,side*.19,.63,0);
      const calf=make(new THREE.CapsuleGeometry(.105,.48,5,10),skin,side*.19,.12,0);
      const sock=make(new THREE.CylinderGeometry(.105,.11,.36,12),socks,side*.19,-.14,.015);
      const shoe=make(new THREE.BoxGeometry(.2,.13,.36),boots,side*.19,-.38,.08);shoe.rotation.x=-.08;
    }
    const floor=make(new THREE.CircleGeometry(1.45,48),new THREE.MeshBasicMaterial({color:0x090d14}),0,-.48,0);floor.rotation.x=-Math.PI/2;floor.scale.set(1.15,.55,1);
    let dragging=false,lastX=0;
    const down=e=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture?.(e.pointerId);};
    const move=e=>{if(!dragging)return;avatar.rotation.y+=(e.clientX-lastX)*.012;lastX=e.clientX;};
    const up=()=>{dragging=false;};
    renderer.domElement.addEventListener("pointerdown",down);renderer.domElement.addEventListener("pointermove",move);renderer.domElement.addEventListener("pointerup",up);renderer.domElement.addEventListener("pointercancel",up);
    const resize=()=>{const w=host.clientWidth||320,h=host.clientHeight||430;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    let frame=0;const render=()=>{renderer.render(scene,camera);frame=requestAnimationFrame(render);};render();
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener("pointerdown",down);renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("pointerup",up);renderer.domElement.removeEventListener("pointercancel",up);scene.traverse(o=>{o.geometry?.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});renderer.dispose();renderer.domElement.remove();};
  },[number,kit]);
  return <div ref={hostRef} className="ishtar-3d-viewer" aria-label="شخصية ثلاثية الأبعاد، اسحب للتدوير"><span className="viewer-hint">اسحب للتدوير 360°</span></div>;
}
