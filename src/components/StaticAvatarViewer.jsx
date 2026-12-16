import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const MAX_GLB_BYTES = 100 * 1024 * 1024;

function disposeObject(root) {
  if (!root) return;
  root.traverse((object) => {
    if (object.geometry) object.geometry.dispose();
    if (!object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value && value.isTexture) value.dispose();
      });
      material.dispose();
    });
  });
}

/**
 * Static GLB viewer for ISHTAR players.
 * The GLTF animation tracks are deliberately ignored; only the camera moves.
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
  const loadIdRef = useRef(0);
  const objectUrlRef = useRef(null);
  const [modelName, setModelName] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);

  const removeCurrentModel = useCallback(() => {
    if (modelRef.current && sceneRef.current) {
      sceneRef.current.remove(modelRef.current);
      disposeObject(modelRef.current);
      modelRef.current = null;
    }
  }, []);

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
    controls.minDistance = 0.8;
    controls.maxDistance = 12;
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
      const height = Math.max(280, host.clientHeight);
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
      loadIdRef.current += 1;
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      cancelAnimationFrame(frameRef.current);
      observer.disconnect();
      controls.dispose();
      removeCurrentModel();
      floor.geometry.dispose();
      floor.material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      rendererRef.current = null;
    };
  }, [removeCurrentModel]);

  const loadModel = async (file) => {
    if (!file) return;
    setError("");
    setReady(false);
    setLoading(true);

    if (!file.name.toLowerCase().endsWith(".glb") || (file.type && file.type !== "model/gltf-binary" && file.type !== "application/octet-stream")) {
      setError("اختار ملف GLB صحيح بصيغة glTF Binary.");
      setLoading(false);
      return;
    }
    if (file.size === 0 || file.size > MAX_GLB_BYTES) {
      setError("حجم الملف غير صالح. الحد الأقصى المسموح 100 ميغابايت.");
      setLoading(false);
      return;
    }

    const currentLoadId = ++loadIdRef.current;
    const objectUrl = URL.createObjectURL(file);
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = objectUrl;

    try {
      const gltf = await new GLTFLoader().loadAsync(objectUrl);
      if (currentLoadId !== loadIdRef.current || !sceneRef.current) {
        disposeObject(gltf.scene);
        return;
      }

      removeCurrentModel();
      const model = gltf.scene;
      // Animation clips are intentionally ignored: the player remains motionless.
      const bounds = new THREE.Box3().setFromObject(model);
      if (bounds.isEmpty()) throw new Error("ملف GLB ما يحتوي مجسماً قابلاً للعرض.");

      const originalSize = bounds.getSize(new THREE.Vector3());
      const originalCenter = bounds.getCenter(new THREE.Vector3());
      const originalHeight = Math.max(originalSize.y, 0.1);
      const scale = 3.05 / originalHeight;
      model.scale.setScalar(scale);
      model.position.set(
        -originalCenter.x * scale,
        -bounds.min.y * scale,
        -originalCenter.z * scale
      );

      model.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.filter(Boolean).forEach((material) => {
          if ("roughness" in material && material.roughness > 0.95) material.roughness = 0.82;
        });
      });

      sceneRef.current.add(model);
      modelRef.current = model;

      const targetY = 1.48;
      const distance = Math.max(4.2, Math.min(7.5, 3.05 / (2 * Math.tan(THREE.MathUtils.degToRad(cameraRef.current.fov / 2))) * 1.35));
      const target = new THREE.Vector3(0, targetY, 0);
      controlsRef.current.target.copy(target);
      cameraRef.current.position.set(0, targetY + 0.18, distance);
      controlsRef.current.minDistance = 0.8;
      controlsRef.current.maxDistance = 10;
      controlsRef.current.update();
      homeRef.current = {
        position: cameraRef.current.position.clone(),
        target: target.clone()
      };
      setModelName(file.name);
      setReady(true);
    } catch (loadError) {
      if (currentLoadId === loadIdRef.current) {
        setError(loadError?.message || "تعذر فتح ملف GLB. تأكد أن الملف صالح.");
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
      if (objectUrlRef.current === objectUrl) objectUrlRef.current = null;
      if (currentLoadId === loadIdRef.current) setLoading(false);
    }
  };

  const resetCamera = () => {
    if (!cameraRef.current || !controlsRef.current || !homeRef.current) return;
    cameraRef.current.position.copy(homeRef.current.position);
    controlsRef.current.target.copy(homeRef.current.target);
    controlsRef.current.update();
  };

  const clearModel = () => {
    loadIdRef.current += 1;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    removeCurrentModel();
    setModelName("");
    setReady(false);
    setLoading(false);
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
        <span className={ready ? "static-avatar-status ready" : "static-avatar-status"}>{loading ? "جاري تحميل المجسم…" : ready ? "مجسم محمّل" : "بانتظار ملف 3D"}</span>
      </div>
      <div className="static-avatar-canvas-wrap">
        <div className="static-avatar-canvas" ref={hostRef} />
        {!ready && (
          <div className="static-avatar-empty">
            <div className="static-avatar-wire"><span /><i /><b /></div>
            <strong>مكان عرض شخصية عشتار</strong>
            <span>{loading ? "جاري تجهيز ملف GLB…" : "ارفع ملف GLB حتى تظهر الشخصية الحقيقية هنا."}</span>
          </div>
        )}
        <div className="static-avatar-controls">
          <button type="button" onClick={resetCamera} disabled={!ready}>إرجاع الواجهة</button>
          <label className="static-avatar-load">
            {loading ? "جاري التحميل…" : "تحميل ملف GLB"}
            <input type="file" accept=".glb,model/gltf-binary" disabled={loading} onChange={(event) => { loadModel(event.target.files?.[0]); event.target.value = ""; }} />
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
