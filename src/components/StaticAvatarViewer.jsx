import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/**
 * Static GLB viewer for the ISHTAR player.
 * The loaded mesh is never animated. Only the camera can orbit and zoom.
 */
export default function StaticAvatarViewer() {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const rendererRef = useRef(null);
  const modelRef = useRef(null);
  const frameRef = useRef(0);
  const homeRef = useRef(null);
  const [modelName, setModelName] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f4f6f9");

    const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 100);
    camera.position.set(0, 1.65, 5.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor("#f4f6f9", 1);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8794a5, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xdce8ff, 1.1);
    fill.position.set(-4, 2, -3);
    scene.add(fill);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 64),
      new THREE.MeshStandardMaterial({ color: "#e6eaf0", roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.015;
    scene.add(floor);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 1.25;
    controls.maxDistance = 9;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.45, 0);
    controls.update();

    sceneRef.current = scene;
    cameraRef.current = camera;
    controlsRef.current = controls;
    rendererRef.current = renderer;
    homeRef.current = {
      position: new THREE.Vector3(0, 1.65, 5.8),
      target: new THREE.Vector3(0, 1.45, 0)
    };

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(300, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const render = () => {
      frameRef.current = requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    return () => {
      cancelAnimationFrame(frameRef.current);
      observer.disconnect();
      controls.dispose();
      if (modelRef.current) {
        scene.remove(modelRef.current);
        modelRef.current.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
            materials.forEach((material) => {
              Object.values(material).forEach((value) => {
                if (value && value.isTexture) value.dispose();
              });
              material.dispose();
            });
          }
        });
      }
      floor.geometry.dispose();
      floor.material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      sceneRef.current = null;
    };
  }, []);

  const loadModel = (file) => {
    if (!file) return;
    setError("");
    setReady(false);
    const objectUrl = URL.createObjectURL(file);
    const loader = new GLTFLoader();
    loader.load(
      objectUrl,
      (gltf) => {
        URL.revokeObjectURL(objectUrl);
        const scene = sceneRef.current;
        if (!scene) return;
        if (modelRef.current) {
          scene.remove(modelRef.current);
          modelRef.current.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
              const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
              materials.forEach((material) => material.dispose());
            }
          });
        }
        const model = gltf.scene;
        // Animation clips are intentionally ignored: the player stays still.
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const height = Math.max(size.y, 0.1);
        const scale = 3.05 / height;
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        model.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.material) {
              const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
              materials.forEach((material) => {
                if ("roughness" in material && material.roughness > 0.95) material.roughness = 0.82;
              });
            }
          }
        });
        scene.add(model);
        modelRef.current = model;
        controlsRef.current.target.set(0, 1.48, 0);
        cameraRef.current.position.set(0, 1.65, 5.8);
        controlsRef.current.update();
        setModelName(file.name);
        setReady(true);
      },
      undefined,
      (loadError) => {
        URL.revokeObjectURL(objectUrl);
        setError(loadError?.message || "تعذر فتح ملف GLB. تأكد أن الملف صالح.");
      }
    );
  };

  const resetCamera = () => {
    if (!cameraRef.current || !controlsRef.current || !homeRef.current) return;
    cameraRef.current.position.copy(homeRef.current.position);
    controlsRef.current.target.copy(homeRef.current.target);
    controlsRef.current.update();
  };

  const clearModel = () => {
    if (modelRef.current && sceneRef.current) {
      sceneRef.current.remove(modelRef.current);
      modelRef.current = null;
    }
    setModelName("");
    setReady(false);
    setError("");
  };

  return (
    <section className="static-avatar-viewer" dir="rtl">
      <div className="static-avatar-head">
        <div>
          <span className="static-avatar-kicker">3D PLAYER VIEWER · PROTOTYPE</span>
          <h3>معاينة اللاعب ثلاثي الأبعاد</h3>
          <p>الشخصية تبقى ثابتة؛ اسحب بإصبعك لتدوير الكاميرا وقرّب بإصبعين للتكبير.</p>
        </div>
        <span className={ready ? "static-avatar-status ready" : "static-avatar-status"}>{ready ? "مجسم محمّل" : "بانتظار ملف 3D"}</span>
      </div>
      <div className="static-avatar-canvas-wrap">
        <div className="static-avatar-canvas" ref={hostRef} />
        {!ready && (
          <div className="static-avatar-empty">
            <div className="static-avatar-wire"><span /><i /><b /></div>
            <strong>مكان عرض شخصية عشتار</strong>
            <span>ارفع ملف GLB حتى تظهر الشخصية الحقيقية هنا.</span>
          </div>
        )}
        <div className="static-avatar-controls">
          <button type="button" onClick={resetCamera} disabled={!ready}>إرجاع الواجهة</button>
          <label className="static-avatar-load">
            تحميل مجسم GLB
            <input type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" onChange={(event) => loadModel(event.target.files?.[0])} />
          </label>
          {ready && <button type="button" onClick={clearModel}>إزالة المجسم</button>}
        </div>
      </div>
      <div className="static-avatar-foot">
        <span>{ready ? modelName : "ماكو مجسم محمّل حالياً — هذا عارض 3D وليس مولّد شخصية."}</span>
        <span>دوران 360° · تقريب وإبعاد · بدون حركة للاعب</span>
      </div>
      {error && <p className="static-avatar-error" role="alert">{error}</p>}
    </section>
  );
}
