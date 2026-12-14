export type MapLayout = "families" | "circle" | "neighborhood";
export type MapEmphasis = "balanced" | "focus" | "connections";
type LayoutNode = { id: string; group: number; kind: string };
type LayoutEdge = { from: string; to: string };
type Point = { x: number; y: number; z: number };

export function layoutTopicGraph(nodes: LayoutNode[], edges: LayoutEdge[], focus: string, layout: MapLayout): Map<string, Point> {
  const positions = new Map<string, Point>();
  const placeRing = (members: LayoutNode[], radius: number, centerX = 0, offset = 0, depth = false) => {
    members.forEach((node, index) => {
      const angle = index / members.length * Math.PI * 2 + offset;
      positions.set(node.id, { x: centerX + Math.cos(angle) * radius, y: Math.sin(angle) * radius * .8, z: depth ? (index % 3 - 1) * 1.1 : 0 });
    });
  };
  if (layout === "circle") {
    placeRing(nodes, 8);
  } else if (layout === "neighborhood") {
    const adjacent = new Set(edges.flatMap((edge) => edge.from === focus ? [edge.to] : edge.to === focus ? [edge.from] : []));
    const selected = nodes.find((node) => node.id === focus);
    if (selected) positions.set(selected.id, { x: 0, y: 0, z: 0 });
    placeRing(nodes.filter((node) => adjacent.has(node.id)), 3);
    placeRing(nodes.filter((node) => node.id !== focus && !adjacent.has(node.id)), 8, 0, .2);
  } else {
    const groups = [...new Set(nodes.map((node) => node.group))].sort((a, b) => a - b);
    groups.forEach((group, groupIndex) => {
      const members = nodes.filter((node) => node.group === group);
      members.forEach((node, index) => {
        const angle = index / members.length * Math.PI * 2 + groupIndex * .6;
        const radius = node.kind === "root" ? 2.1 : 3.15;
        positions.set(node.id, { x: (groupIndex - (groups.length - 1) / 2) * 6.2 + Math.cos(angle) * radius, y: Math.sin(angle) * radius * .8, z: (index % 3 - 1) * 1.1 });
      });
    });
  }
  return positions;
}
