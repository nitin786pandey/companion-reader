"use client";
import { useState, useEffect, useCallback } from "react";
import { ReactFlow, Background, Controls, type Node, type Edge, MarkerType } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { PaperSection } from "@/lib/types";

interface SectionMapModeProps {
    activeSection: PaperSection | null;
}

interface GraphNode { id: string; label: string; type: string }
interface GraphEdge { source: string; target: string; label: string }
interface SectionGraph { nodes: GraphNode[]; edges: GraphEdge[] }

const TYPE_COLORS: Record<string, string> = {
    concept: "#60a5fa",
    method: "#34d399",
    result: "#f87171",
    metric: "#fbbf24",
};

export default function SectionMapMode({ activeSection }: SectionMapModeProps) {
    const [graph, setGraph] = useState<SectionGraph | null>(null);
    const [loading, setLoading] = useState(false);
    const [lastSectionId, setLastSectionId] = useState<string | null>(null);

    const fetchGraph = useCallback(async (section: PaperSection) => {
        setLoading(true);
        setGraph(null);
        try {
            const text = section.paragraphs.join("\n");
            const res = await fetch("/api/section-map", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ sectionText: text }),
            });
            const data: SectionGraph = await res.json();
            setGraph(data);
        } catch {
            setGraph(null);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        if (!activeSection) return;
        if (activeSection.id === lastSectionId) return;
        setLastSectionId(activeSection.id);
        fetchGraph(activeSection);
    }, [activeSection?.id, fetchGraph]);

    if (!activeSection) return (
        <div className="flex items-center justify-center h-32 text-sm" style={{ color: "var(--text-muted)" }}>
            Load a paper to see the concept map.
        </div>
    );

    if (loading) return (
        <div className="flex flex-col items-center justify-center h-48 gap-3">
            <div className="w-6 h-6 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Building concept map…</p>
        </div>
    );

    if (!graph) return (
        <div className="flex items-center justify-center h-32 text-sm" style={{ color: "var(--text-muted)" }}>
            No graph available for this section.
        </div>
    );

    // Build ReactFlow nodes/edges
    const angle = (2 * Math.PI) / (graph.nodes.length || 1);
    const radius = 120;

    const rfNodes: Node[] = graph.nodes.map((n, i) => ({
        id: n.id,
        data: { label: n.label },
        position: {
            x: 180 + radius * Math.cos(i * angle),
            y: 160 + radius * Math.sin(i * angle),
        },
        style: {
            background: TYPE_COLORS[n.type] ?? "#94a3b8",
            color: "#000",
            border: "none",
            borderRadius: 8,
            padding: "6px 12px",
            fontSize: 11,
            fontWeight: 600,
        },
    }));

    const rfEdges: Edge[] = graph.edges.map((e, i) => ({
        id: `e${i}`,
        source: e.source,
        target: e.target,
        label: e.label,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: { stroke: "#4b5563", strokeWidth: 1.5 },
        labelStyle: { fontSize: 9, fill: "#9ca3af", fontFamily: "var(--font-sans)" },
    }));

    return (
        <div className="h-full w-full" style={{ minHeight: 340 }}>
            <p className="text-xs uppercase tracking-widest mb-2 px-4 pt-3 font-medium" style={{ color: "var(--text-muted)" }}>
                {activeSection.heading}
            </p>
            <div style={{ height: "calc(100% - 32px)" }}>
                <ReactFlow
                    nodes={rfNodes}
                    edges={rfEdges}
                    fitView
                    proOptions={{ hideAttribution: true }}
                >
                    <Background color="#333" gap={16} size={0.5} />
                    <Controls showInteractive={false} />
                </ReactFlow>
            </div>
        </div>
    );
}
