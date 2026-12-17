import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import Delaunator from "delaunator";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FilesetResolver, FaceLandmarker, PoseLandmarker } from "@mediapipe/tasks-vision";
import { buildFaceVertices, clipToFaceOval } from "../lib/faceGeometry.js";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm";
const FACE = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const POSE = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const skin = "#bd8768";
const mat = (color, map) => new THREE.MeshStandardMaterial({ color, map, roughness: 0.88, side: THREE.DoubleSide });
function ball(root, name, p, s, color, detail = 24) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, detail, detail), mat(color));
  m.name = name; m.position.set(...p); m.scale.set(...s); m.castShadow = true; root.add(m); return m;
}
function bone(root, name, a, b, radius, color) {
  const v1 = new THREE.Vector3(...a), v2 = new THREE.Vector3(...b), d = v2.clone().sub(v1);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius * .9, radius, d.length(), 16), mat(color));
  m.name = name; m.position.copy(v1).add(v2).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize()); m.castShadow = true; root.add(m);
  ball(root, name + "A", a, [radius,radius,radius], color, 14); ball(root, name + "B", b, [radius*.9,radius*.9,radius*.9], color, 14);
}
function makePlayer(image, facePoints, posePoints) {
  const root = new THREE.Group(); root.name = "ISHTAR_Static_Player_Prototype";
  // Rear head volume and separate hair pieces; the front facial surface is photo-textured.
  ball(root, "HeadVolume", [0,1.72,-.02], [.59,.75,.46], skin, 36);
  ball(root, "Neck", [0,1.03,0], [.22,.31,.22], skin, 20);
  ball(root, "HairCap", [0,2.18,-.025], [.61,.36,.49], "#211e1d", 32);
  ball(root, "HairFringe", [0,2.02,.32], [.53,.18,.15], "#211e1d", 24);
  const xs=facePoints.map(p=>p.x),ys=facePoints.map(p=>p.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2,faceWidth=Math.max(maxX-minX,.001),faceHeight=Math.max(maxY-minY,.001);
  const pts = facePoints.map(p => [p.x,p.y]);
  const rawTriangles = Array.from(Delaunator.from(pts).triangles);
  const triangles = clipToFaceOval(rawTriangles, facePoints);
  if (!triangles.length) throw new Error("تعذر تحديد حدود الوجه بصورة آمنة.");
  // Normalize in pixel space so portrait and landscape photos keep the same facial proportions.
  const normalizedFace = buildFaceVertices(facePoints, image.naturalWidth, image.naturalHeight, 1.22);
  const pos=[], uv=[];
  facePoints.forEach((p, i) => {
    const offset = i * 3, uvOffset = i * 2;
    const z = normalizedFace.positions[offset + 2];
    pos.push(normalizedFace.positions[offset], 1.72 + normalizedFace.positions[offset + 1],
      .36 + Math.max(-.08, Math.min(.1, -z * .7)));
    uv.push(normalizedFace.uvs[uvOffset], normalizedFace.uvs[uvOffset + 1]);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(Array.from(triangles)); geo.computeVertexNormals();
  const canvas=document.createElement("canvas"); canvas.width=image.naturalWidth; canvas.height=image.naturalHeight;
  canvas.getContext("2d").drawImage(image,0,0);
  const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace; tex.flipY=false;
  const face=new THREE.Mesh(geo,mat("#ffffff",tex)); face.name="Photo_Face_Texture"; root.add(face);

  // Reusable ISHTAR maroon kit base; unseen details are intentionally approximate.
  ball(root,"ISHTAR_Maroon_Jersey",[0,.48,0],[.76,.78,.39],"#743653",32);
  // Preserve visible chest identifiers from the supplied shirt photo as separate decals.
  const decal=(name,sx,sy,sw,sh,x,y,w,h)=>{
    const c=document.createElement("canvas");c.width=256;c.height=160;
    const scaleX=image.naturalWidth/1012,scaleY=image.naturalHeight/1536;
    c.getContext("2d").drawImage(image,sx*scaleX,sy*scaleY,sw*scaleX,sh*scaleY,0,0,c.width,c.height);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    const d=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.9,side:THREE.DoubleSide}));
    d.name=name;d.position.set(x,y,.397);root.add(d);
  };
  decal("Player_Number_A17",350,850,105,75,-.34,.55,.31,.19);
  decal("ISHTAR_Chest_Crest",645,815,110,115,.34,.55,.22,.23);
  ball(root,"LeftShoulder",[-.61,.78,0],[.3,.29,.32],"#743653");
  ball(root,"RightShoulder",[.61,.78,0],[.3,.29,.32],"#743653");
  const pose=posePoints||[];
  const at=(i,fallback)=>{const p=pose[i];return p&&p.visibility>.2?[(.5-p.x)*1.8,(.58-p.y)*2.8,.12-(p.z||0)*.3]:fallback;};
  const ls=at(11,[-.58,.72,.12]), le=at(13,[-.45,.03,.36]), lw=at(15,[.45,-.18,.42]);
  const rs=at(12,[.58,.72,.12]), re=at(14,[.43,-.13,.46]), rw=at(16,[-.42,-.18,.48]);
  bone(root,"LeftUpperArm",ls,le,.16,skin); bone(root,"LeftForearm",le,lw,.13,skin);
  bone(root,"RightUpperArm",rs,re,.16,skin); bone(root,"RightForearm",re,rw,.13,skin);
  // Lower body is an estimate: the supplied portrait does not show it.
  ball(root,"Shorts",[0,-.28,0],[.55,.3,.34],"#292c38");
  bone(root,"LeftLeg",[-.27,-.48,0],[-.27,-1.25,0],.16,skin);
  bone(root,"RightLeg",[.27,-.48,0],[.27,-1.25,0],.16,skin);
  ball(root,"LeftBoot",[-.27,-1.34,.1],[.2,.12,.34],"#202b3b");
  ball(root,"RightBoot",[.27,-1.34,.1],[.2,.12,.34],"#202b3b");
  return root;
}
function dispose(root) {
  root?.traverse(o=>{o.geometry?.dispose(); const ms=Array.isArray(o.material)?o.material:o.material?[o.material]:[];ms.forEach(m=>{Object.values(m).forEach(v=>{if(v?.isTexture)v.dispose();});m.dispose();});});
}

export default function PhotoToAvatarBuilder() {
  const [photo,setPhoto]=useState(""),[status,setStatus]=useState("ارفع صورة اللاعب للبدء."),[busy,setBusy]=useState(false),[note,setNote]=useState(""),[error,setError]=useState(""),[validated,setValidated]=useState(false);
  const host=useRef(null), scene=useRef(null), model=useRef(null), controls=useRef(null), objectUrl=useRef("");
  useEffect(()=>{
    const el=host.current;if(!el)return;
    const s=new THREE.Scene();s.background=new THREE.Color("#f4f6f9");
    const camera=new THREE.PerspectiveCamera(35,1,.01,100);camera.position.set(0,.7,6.4);
    const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
    s.add(new THREE.HemisphereLight(0xffffff,0x8290a3,2));
    const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(3,5,4);s.add(light);
    const floor=new THREE.Mesh(new THREE.CircleGeometry(2,48),mat("#e7ebf0"));floor.rotation.x=-Math.PI/2;floor.position.y=-1.52;s.add(floor);
    const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.enablePan=false;orbit.target.set(0,.4,0);orbit.update();
    scene.current=s;controls.current=orbit;
    const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(280,el.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
    const observer=new ResizeObserver(resize);observer.observe(el);resize();
    let frame;const render=()=>{frame=requestAnimationFrame(render);orbit.update();renderer.render(s,camera);};render();
    return()=>{cancelAnimationFrame(frame);observer.disconnect();orbit.dispose();if(model.current)dispose(model.current);floor.geometry.dispose();floor.material.dispose();renderer.dispose();renderer.domElement.remove();if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);};
  },[]);
  const choose=e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>12*1024*1024){setError("حجم الصورة يجب أن يكون أقل من 12 ميغابايت.");return;}if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=URL.createObjectURL(f);setPhoto(objectUrl.current);setError("");setNote("");setValidated(false);setStatus("الصورة جاهزة للتحليل.");};
  const build=async()=>{
    if(!photo)return;setBusy(true);setError("");setStatus("تحميل نماذج تحليل الوجه والجسم المفتوحة…");
    try{
      const image=new Image();image.src=photo;await image.decode();
      const vision=await FilesetResolver.forVisionTasks(WASM);
      let faceTask=null,poseTask=null,fr,pr;
      try{
        faceTask=await FaceLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:FACE,delegate:"CPU"},runningMode:"IMAGE",numFaces:1});
        poseTask=await PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:POSE,delegate:"CPU"},runningMode:"IMAGE",numPoses:1});
        fr=faceTask.detect(image);pr=poseTask.detect(image);
      }finally{
        try{faceTask?.close();}finally{poseTask?.close();}
      }
      if(!fr.faceLandmarks?.[0])throw new Error("لم يتم تحديد الوجه. استخدم صورة أمامية واضحة.");
      const player=makePlayer(image,fr.faceLandmarks[0],pr.poseLandmarks?.[0]||[]);
      if(model.current){scene.current.remove(model.current);dispose(model.current);}
      scene.current.add(player);model.current=player;const meshList=[];player.traverse(o=>{if(o.isMesh)meshList.push(o);});const triCount=meshList.reduce((n,o)=>n+(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position?.count||0)/3,0);const bounds=new THREE.Box3().setFromObject(player);const dims=bounds.getSize(new THREE.Vector3());if(meshList.length<10||triCount<100||!Number.isFinite(dims.x)||dims.y<1)throw new Error("فشل فحص بنية المجسم.");setValidated(true);setNote("اجتاز فحص البنية: "+meshList.length+" أجزاء و"+Math.round(triCount)+" مثلث تقريباً. الفحص لا يقيس التشابه البصري. النموذج هندسي أولي: خامة الوجه من الصورة، لكن عمق الرأس والشعر والجسم والجزء السفلي تقديري، وليس بمستوى FIFA بعد.");
      setStatus("تم بناء النموذج الأولي. لف الكاميرا وافحصه قبل التصدير.");
    }catch(e){setError(e?.message||"تعذر بناء النموذج. تأكد من اتصال الإنترنت.");setStatus("تعذر إنشاء النموذج.");}
    finally{setBusy(false);}
  };
  const exportGlb=async()=>{if(!model.current||!validated)return;try{setBusy(true);setStatus("تصدير GLB وإعادة قراءته للتحقق…");const data=await new GLTFExporter().parseAsync(model.current,{binary:true});const parsed=await new GLTFLoader().parseAsync(data,"");let count=0,triangles=0;parsed.scene.traverse(o=>{if(o.isMesh){count++;triangles+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position?.count||0)/3;}});if(count<10||triangles<100)throw new Error("فشل فحص ملف GLB.");const url=URL.createObjectURL(new Blob([data],{type:"model/gltf-binary"}));const a=document.createElement("a");a.href=url;a.download="ishtar-player-prototype.glb";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus("اجتاز ملف GLB فحص التصدير وإعادة القراءة. هذا فحص تقني وليس تقييماً للتشابه.");}catch(e){setError("فشل التحقق من GLB: "+(e?.message||"خطأ"));setStatus("لم يتم اعتماد ملف GLB.");}finally{setBusy(false);}};
  return <section className="photo-avatar-builder" dir="rtl">
    <div className="photo-avatar-builder-head"><span>ISHTAR · IN-HOUSE 3D BUILDER</span><h3>بناء شخصية اللاعب من صورته</h3><p>تحليل الوجه والجسم داخل المتصفح، دون خدمة توليد مدفوعة.</p></div>
    <div className="photo-avatar-builder-grid">
      <div className="photo-avatar-controls">
        <label className="avatar-upload-btn">اختيار صورة اللاعب<input type="file" accept="image/*" onChange={choose}/></label>
        <button className="primary-btn" disabled={!photo||busy} onClick={build}>{busy?"جاري البناء…":"إنشاء مجسم 3D أولي"}</button>
        <button className="outline-btn" disabled={!validated||busy} onClick={exportGlb}>تصدير GLB</button>
        <p>{status}</p>{note&&<small>{note}</small>}{error&&<p className="static-avatar-error">{error}</p>}
        <small>تنزيل نماذج MediaPipe مفتوحة المصدر لأول استخدام يتطلب الإنترنت. الصورة لا تُرسل إلى fal أو API مدفوع.</small>
      </div>
      <div className="photo-avatar-preview"><div ref={host}/><span>اسحب لتدوير الكاميرا · قرّب بإصبعين</span></div>
    </div>
  </section>;
}
