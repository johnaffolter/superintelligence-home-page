"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import styles from "./topic-graph.module.css";

type Node = { id: string; label: string; group: number; kind: string; href: string };
type Edge = { from: string; to: string; basis: "ontology" | "editorial" };

export function TopicUniverse({ nodes, edges, focus }: { nodes: Node[]; edges: Edge[]; focus: string }) {
  const container = useRef<HTMLDivElement>(null);
  const zoom = useRef<(factor: number) => void>(() => {});
  const [unavailable, setUnavailable] = useState(false);
  const [resetView, setResetView] = useState(0);

  useEffect(() => {
    const host = container.current;
    if (!host) return;
    const focusNeighbors = new Set(edges.flatMap((edge) => edge.from === focus ? [edge.to] : edge.to === focus ? [edge.from] : []));
    const positions = new Map<string, THREE.Vector3>();
    const grouped = Array.from(new Set(nodes.map((node) => node.group))).sort();
    for (const [groupIndex, group] of grouped.entries()) {
      const members = nodes.filter((node) => node.group === group);
      members.forEach((node, i) => {
        const angle = (i / members.length) * Math.PI * 2 + groupIndex * 0.6;
        const radius = node.kind === "root" ? 2.1 : 3.15;
        positions.set(node.id, new THREE.Vector3((groupIndex - (grouped.length - 1) / 2) * 6.2 + Math.cos(angle) * radius, Math.sin(angle) * radius * 0.8, (i % 3 - 1) * 1.1));
      });
    }
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setUnavailable(true);
      const canvas = document.createElement("canvas");
      host.appendChild(canvas);
      const draw = () => {
        const width = host.clientWidth;
        const height = host.clientHeight;
        canvas.width = width * Math.min(window.devicePixelRatio, 2);
        canvas.height = height * Math.min(window.devicePixelRatio, 2);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.scale(canvas.width / width, canvas.height / height);
        const point = (id: string) => {
          const p = positions.get(id)!;
          return { x: width / 2 + p.x * width / 25, y: height / 2 - p.y * height / 10 };
        };
        for (const edge of edges) {
          const a = point(edge.from), b = point(edge.to);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = edge.basis === "ontology" ? "#87b8b8" : "#c2aa79";
          ctx.globalAlpha = edge.from === focus || edge.to === focus ? 1 : .4;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        for (const node of nodes) {
          const p = point(node.id);
          ctx.beginPath();
          ctx.arc(p.x, p.y, node.id === focus ? 4 : 3, 0, Math.PI * 2);
          ctx.fillStyle = node.id === focus ? "#f4d99b" : focusNeighbors.has(node.id) ? "#e6f5f2" : "#75999e";
          ctx.fill();
          if (node.id === focus || focusNeighbors.has(node.id)) {
            ctx.font = "11px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(node.label, p.x, p.y - 7, width / 3);
          }
        }
      };
      const selectNode = (event: MouseEvent) => {
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left, y = event.clientY - rect.top;
        const closest = nodes.map((node) => {
          const point = positions.get(node.id)!;
          return { node, distance: Math.hypot(x - (rect.width / 2 + point.x * rect.width / 25), y - (rect.height / 2 - point.y * rect.height / 10)) };
        }).sort((a, b) => a.distance - b.distance)[0];
        if (closest && closest.distance <= 18) window.location.assign(closest.node.href);
      };
      canvas.addEventListener("click", selectNode);
      const observer = new ResizeObserver(draw);
      observer.observe(host);
      draw();
      return () => { observer.disconnect(); canvas.removeEventListener("click", selectNode); canvas.remove(); };
    }
    setUnavailable(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x101e27, 1);
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 2, 24);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 15;
    controls.maxDistance = 35;
    controls.enableDamping = false;
    controls.enableZoom = false;
    const disposables: Array<{ dispose: () => void }> = [];
    const markers: THREE.Mesh[] = [];
    for (const edge of edges) {
      const from = positions.get(edge.from);
      const to = positions.get(edge.to);
      if (!from || !to) continue;
      const highlighted = edge.from === focus || edge.to === focus;
      const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
      const material = new THREE.LineBasicMaterial({ color: edge.basis === "ontology" ? 0x87b8b8 : 0xc2aa79, transparent: true, opacity: highlighted ? 0.95 : 0.35 });
      scene.add(new THREE.Line(geometry, material));
      disposables.push(geometry, material);
    }
    for (const node of nodes) {
      const position = positions.get(node.id)!;
      const isFocus = node.id === focus;
      const related = focusNeighbors.has(node.id);
      const geometry = new THREE.SphereGeometry(isFocus ? 0.19 : node.kind === "root" ? 0.14 : 0.1, 16, 12);
      const material = new THREE.MeshBasicMaterial({ color: isFocus ? 0xf4d99b : related ? 0xb9e3dd : 0x75999e });
      const sphere = new THREE.Mesh(geometry, material);
      sphere.position.copy(position);
      sphere.userData.href = node.href;
      markers.push(sphere);
      scene.add(sphere);
      disposables.push(geometry, material);
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 64;
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.font = `${isFocus ? "700" : "500"} 25px sans-serif`;
      context.fillStyle = isFocus ? "#f4d99b" : related ? "#e6f5f2" : "#b2c7c9";
      context.textAlign = "center";
      context.fillText(node.label, 256, 39, 500);
      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.position.copy(position).add(new THREE.Vector3(0, 0.3, 0));
      sprite.scale.set(3.6, 0.45, 1);
      scene.add(sprite);
      disposables.push(texture, spriteMaterial);
    }
    const render = () => renderer.render(scene, camera);
    zoom.current = (factor) => {
      const distance = THREE.MathUtils.clamp(camera.position.length() * factor, controls.minDistance, controls.maxDistance);
      camera.position.setLength(distance);
      controls.update();
      render();
    };
    const raycaster = new THREE.Raycaster();
    let start: { x: number; y: number } | null = null;
    const pointerDown = (event: PointerEvent) => { start = { x: event.clientX, y: event.clientY }; };
    const pointerUp = (event: PointerEvent) => {
      if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const pointer = new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const selected = raycaster.intersectObjects(markers)[0]?.object;
      if (selected?.userData.href) window.location.assign(selected.userData.href as string);
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 600 ? 32 : 24;
      camera.updateProjectionMatrix();
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    controls.addEventListener("change", render);
    resize();
    return () => {
      observer.disconnect();
      controls.removeEventListener("change", render);
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      zoom.current = () => {};
      controls.dispose();
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [nodes, edges, focus, resetView]);

  return <div className={styles.universeWrap}>
    <div ref={container} className={styles.universe} role="img" aria-label={`${unavailable ? "Two-dimensional" : "Three-dimensional"} overview of ${nodes.length} topics and ${edges.length} connections. The selected topic and its direct connections are highlighted. Use the topic links below for an accessible list.`} />
    <div className={styles.universeFooter}>
      <p>{unavailable ? "2D view · Select a point or use the topic list below" : "Drag to rotate · Select a point to explore · Use the topic list for keyboard navigation"}</p>
      {!unavailable && <div className={styles.universeActions}>
        <button type="button" className={styles.resetView} onClick={() => zoom.current(.8)}>Zoom in</button>
        <button type="button" className={styles.resetView} onClick={() => zoom.current(1.25)}>Zoom out</button>
        <button type="button" className={styles.resetView} onClick={() => setResetView((version) => version + 1)}>Reset view</button>
      </div>}
    </div>
    <div className={styles.legend} aria-label="Map legend"><span><i className={styles.legendRegistry} /> Topic hierarchy</span><span><i className={styles.legendEditorial} /> Editorial connection</span><span><i className={styles.legendFocus} /> Focus topic</span></div>
  </div>;
}
