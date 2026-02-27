import { NextRequest, NextResponse } from "next/server";
import { chatJSON } from "@/lib/llm";
import { SECTION_MAP_PROMPT } from "@/lib/prompts";

export const maxDuration = 30;

interface GraphNode { id: string; label: string; type: "concept" | "method" | "result" | "metric"; }
interface GraphEdge { source: string; target: string; label: string; }
interface SectionGraph { nodes: GraphNode[]; edges: GraphEdge[]; }

export async function POST(req: NextRequest) {
    try {
        const { sectionText } = await req.json();
        if (!sectionText) return NextResponse.json({ error: "sectionText is required" }, { status: 400 });

        const result = await chatJSON<SectionGraph>(
            [{ role: "user", content: `${SECTION_MAP_PROMPT}\n\nSection text:\n${sectionText.slice(0, 5000)}` }],
            { maxTokens: 1024 }
        );

        return NextResponse.json(result);
    } catch (err) {
        console.error("[section-map]", err);
        const message = err instanceof Error ? err.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
