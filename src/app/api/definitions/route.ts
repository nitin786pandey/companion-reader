import { NextRequest, NextResponse } from "next/server";
import { chatJSON } from "@/lib/llm";
import { DEFINITION_PROMPT } from "@/lib/prompts";
import { TermDefinition } from "@/lib/types";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
    try {
        const { term, sectionContext, paperTitle } = await req.json();

        if (!term) return NextResponse.json({ error: "term is required" }, { status: 400 });

        const prompt = DEFINITION_PROMPT.replace("{title}", paperTitle || "this paper");
        const result = await chatJSON<Omit<TermDefinition, "term" | "usageCount">>(
            [
                {
                    role: "user",
                    content: `${prompt}\n\nTerm: "${term}"\n\nParagraph context:\n${sectionContext || "(no context provided)"}`,
                },
            ],
            { maxTokens: 512 }
        );

        return NextResponse.json({ term, usageCount: 1, ...result } satisfies TermDefinition);
    } catch (err) {
        console.error("[definitions]", err);
        const message = err instanceof Error ? err.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
