import { NextRequest, NextResponse } from "next/server";
import { chat } from "@/lib/llm";
import { ASK_PROMPT } from "@/lib/prompts";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
    try {
        const { question, paperContext, activeSectionText } = await req.json();
        if (!question) return NextResponse.json({ error: "question is required" }, { status: 400 });

        const prompt = ASK_PROMPT
            .replace("{paperContext}", (paperContext || "").slice(0, 8000))
            .replace("{activeSectionText}", (activeSectionText || "").slice(0, 2000))
            .replace("{question}", question);

        const answer = await chat(
            [{ role: "user", content: prompt }],
            { maxTokens: 1024 }
        );

        return NextResponse.json({ answer });
    } catch (err) {
        console.error("[ask]", err);
        const message = err instanceof Error ? err.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
