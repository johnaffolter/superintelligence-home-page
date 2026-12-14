"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { layoutTopicGraph, type MapEmphasis, type MapLayout } from "@/lib/topic-graph-layout";
import styles from "./topic-graph.module.css";

type Node = { id: string; label: string; group: number; kind: string; href: string };
type Edge = { from: string; to: string; basis: "ontology" | "editorial" };

const palette = { background: "#101e27", text: "#e6f5f2", muted: "#87b8b8", editorial: "#c2aa79", focus: "#f4d99b" };

export function TopicUniverse({ nodes, edges, focus, layout, emphasis }: { nodes: Node[]; edges: Edge[]; focus: string; layout: MapLayout; emphasis: MapEmphasis }) {
  const container = useRef<HTMLDivElement>(null);
  const zoom = useRef<(factor: number) => void>(() => {});
  const [unavailable, setUnavailable] = useState(false);
  const [resetView, setResetView] = useState(0);

  useEffect(() => {
    const host = container.current;
    if (!host) return;
    const focusNeighbors = new Set(edges.flatMap((edge) => edge.from === focus ? [edge.to] : edge.to === focus ? [edge.from] : []));
    const positions = new Map(Array.from(layoutTopicGraph(nodes, edges, focus, layout), ([id, point]) => [id, new THREE.Vector3(point.x, point.y, point.z)]));
    const edgeOpacity = (highlighted: boolean) => highlighted ? .95 : emphasis === "focus" ? .1 : emphasis === "connections" ? .65 : .3;
    let renderer: THREE.WebGLRenderer;
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
      if (!context) throw new Error("WebGL unavailable");
      renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
    } catch {
      setUnavailable(true);
      const canvas = document.createElement("canvas");
      host.appendChild(canvas);
      const point = (id: string, width: number, height: number) => {
        const p = positions.get(id)!;
        return { x: width / 2 + p.x * width / 23, y: height / 2 - p.y * height / (layout === "families" ? 7.5 : 16) };
      };
      const draw = () => {
        const width = host.clientWidth;
        const height = host.clientHeight;
        if (!width || !height) return;
        const ratio = Math.min(window.devicePixelRatio, 2);
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.scale(ratio, ratio);
        for (const edge of edges) {
          const a = point(edge.from, width, height), b = point(edge.to, width, height);
          const highlighted = edge.from === focus || edge.to === focus;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.setLineDash(edge.basis === "editorial" ? [4, 4] : []);
          ctx.strokeStyle = edge.basis === "ontology" ? palette.muted : palette.editorial;
          ctx.globalAlpha = edgeOpacity(highlighted);
          ctx.lineWidth = highlighted ? 1.7 : 1;
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        for (const node of nodes) {
          const p = point(node.id, width, height);
          const selected = node.id === focus;
          const related = focusNeighbors.has(node.id);
          if (selected || related) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, selected ? 11 : 8, 0, Math.PI * 2);
            ctx.fillStyle = selected ? "rgba(244, 217, 155, .16)" : "rgba(230, 245, 242, .12)";
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, selected ? 5 : related ? 4 : 3, 0, Math.PI * 2);
          ctx.fillStyle = selected ? palette.focus : related ? palette.text : palette.muted;
          ctx.fill();
        }
        const labels = nodes.filter((node) => node.id === focus || focusNeighbors.has(node.id)).sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
        const placed: { x: number; y: number; width: number; height: number }[] = [];
        for (const node of labels) {
          const p = point(node.id, width, height);
          ctx.font = `${node.id === focus ? "700" : "500"} 12px system-ui, sans-serif`;
          const maxWidth = Math.min(130, width * .42);
          const lines: string[] = [];
          for (const word of node.label.split(" ")) {
            const last = lines.length - 1;
            if (last < 0 || ctx.measureText(`${lines[last]} ${word}`).width > maxWidth - 16) lines.push(word);
            else lines[last] += ` ${word}`;
          }
          const boxWidth = Math.min(maxWidth, Math.max(...lines.map((line) => ctx.measureText(line).width)) + 16);
          const boxHeight = lines.length * 15 + 10;
          const candidates = [
            { x: p.x + 10, y: p.y - boxHeight - 6 },
            { x: p.x - boxWidth - 10, y: p.y - boxHeight - 6 },
            { x: p.x + 10, y: p.y + 8 },
            { x: p.x - boxWidth - 10, y: p.y + 8 },
            { x: p.x - boxWidth / 2, y: p.y - boxHeight - 13 },
            { x: p.x - boxWidth / 2, y: p.y + 13 },
          ];
          const box = candidates.map(({ x, y }) => ({ x: Math.max(4, Math.min(width - boxWidth - 4, x)), y: Math.max(4, Math.min(height - boxHeight - 4, y)), width: boxWidth, height: boxHeight })).find((candidate) => !placed.some((other) => candidate.x < other.x + other.width + 3 && candidate.x + candidate.width + 3 > other.x && candidate.y < other.y + other.height + 3 && candidate.y + candidate.height + 3 > other.y));
          if (!box) continue;
          placed.push(box);
          ctx.fillStyle = palette.background;
          ctx.strokeStyle = node.id === focus ? palette.focus : palette.muted;
          ctx.lineWidth = .8;
          ctx.beginPath();
          ctx.roundRect(box.x, box.y, box.width, box.height, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = node.id === focus ? palette.focus : palette.text;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          lines.forEach((line, index) => ctx.fillText(line, box.x + 8, box.y + 12.5 + index * 15));
        }
      };
      const selectNode = (event: MouseEvent) => {
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left, y = event.clientY - rect.top;
        const closest = nodes.map((node) => {
          const p = point(node.id, rect.width, rect.height);
          return { node, distance: Math.hypot(x - p.x, y - p.y) };
        }).sort((a, b) => a.distance - b.distance)[0];
        if (closest && closest.distance <= 22) window.location.assign(closest.node.href);
      };
      canvas.addEventListener("click", selectNode);
      const observer = new ResizeObserver(draw);
      observer.observe(host);
      draw();
      return () => { observer.disconnect(); canvas.removeEventListener("click", selectNode); canvas.remove(); };
    }
    setUnavailable(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(palette.background, 1);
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
      const from = positions.get(edge.from), to = positions.get(edge.to);
      if (!from || !to) continue;
      const highlighted = edge.from === focus || edge.to === focus;
      const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
      const options = { color: edge.basis === "ontology" ? palette.muted : palette.editorial, transparent: true, opacity: edgeOpacity(highlighted) };
      const material = edge.basis === "editorial" ? new THREE.LineDashedMaterial({ ...options, dashSize: .16, gapSize: .12 }) : new THREE.LineBasicMaterial(options);
      const line = new THREE.Line(geometry, material);
      if (edge.basis === "editorial") line.computeLineDistances();
      scene.add(line);
      disposables.push(geometry, material);
    }
    for (const node of nodes) {
      const position = positions.get(node.id)!;
      const isFocus = node.id === focus;
      const related = focusNeighbors.has(node.id);
      const geometry = new THREE.SphereGeometry(isFocus ? .2 : related ? .15 : .1, 24, 16);
      const material = new THREE.MeshBasicMaterial({ color: isFocus ? palette.focus : related ? palette.text : palette.muted });
      const sphere = new THREE.Mesh(geometry, material);
      sphere.position.copy(position);
      sphere.userData.href = node.href;
      markers.push(sphere);
      scene.add(sphere);
      disposables.push(geometry, material);
      if (!isFocus && !related) continue;
      const canvas = document.createElement("canvas");
      canvas.width = 768;
      canvas.height = 100;
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.font = `${isFocus ? "700" : "500"} 29px system-ui, sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      const textWidth = Math.min(context.measureText(node.label).width + 32, 740);
      context.fillStyle = palette.background;
      context.strokeStyle = isFocus ? palette.focus : palette.muted;
      context.lineWidth = 2;
      context.beginPath();
      context.roundRect((768 - textWidth) / 2, 24, textWidth, 52, 8);
      context.fill();
      context.stroke();
      context.fillStyle = isFocus ? palette.focus : palette.text;
      context.fillText(node.label, 384, 50, 708);
      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.position.copy(position).add(new THREE.Vector3(0, .42, 0));
      sprite.scale.set(4.6, .6, 1);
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
    let fittedDistance = 0;
    const resize = () => {
      const width = host.clientWidth, height = host.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const vertical = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const points = [...positions.values()];
      const extentX = Math.max(1, ...points.map((point) => Math.abs(point.x))) + 2.5;
      const extentY = Math.max(1, ...points.map((point) => Math.abs(point.y))) + 1;
      const depth = Math.max(0, ...points.map((point) => Math.abs(point.z)));
      const nextFit = Math.max(extentY / vertical, extentX / (vertical * camera.aspect)) + depth + 1;
      const zoomRatio = fittedDistance ? camera.position.length() / fittedDistance : 1;
      fittedDistance = nextFit;
      controls.minDistance = nextFit * .6;
      controls.maxDistance = nextFit * 1.8;
      camera.position.setLength(THREE.MathUtils.clamp(nextFit * zoomRatio, controls.minDistance, controls.maxDistance));
      camera.updateProjectionMatrix();
      controls.update();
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
  }, [nodes, edges, focus, layout, emphasis, resetView]);

  return <div className={styles.universeWrap}>
    <div className={styles.universeTopline}><span>Topic network</span><span>{unavailable ? "2D view" : "3D view"}</span></div>
    <div ref={container} className={styles.universe} role="img" aria-label={`${unavailable ? "Two-dimensional" : "Three-dimensional"} overview of ${nodes.length} topics and ${edges.length} connections. The selected topic and its direct connections are highlighted. Use the topic links below for an accessible list.`} />
    <div className={styles.universeFooter}>
      <p>{unavailable ? "Select a point or browse topics below" : "Drag to rotate · Select a point to explore"}</p>
      {!unavailable && <div className={styles.universeActions}>
        <button type="button" className={styles.resetView} onClick={() => zoom.current(.8)}>Zoom in</button>
        <button type="button" className={styles.resetView} onClick={() => zoom.current(1.25)}>Zoom out</button>
        <button type="button" className={styles.resetView} onClick={() => setResetView((version) => version + 1)}>Reset view</button>
      </div>}
    </div>
    <div className={styles.legend} aria-label="Map legend"><span><i className={styles.legendRegistry} /> Topic hierarchy</span><span><i className={styles.legendEditorial} /> Editorial connection</span><span><i className={styles.legendFocus} /> Focus topic</span></div>
  </div>;
}
