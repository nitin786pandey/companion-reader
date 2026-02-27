import { NextRequest, NextResponse } from "next/server";
import { chatJSON } from "@/lib/llm";
import { SECTION_TERMS_PROMPT } from "@/lib/prompts";
import { PaperTerm, RhetoricalRole } from "@/lib/types";

export const maxDuration = 30;

interface SectionTermsResult {
    terms: PaperTerm[];
    rhetoricalRole: RhetoricalRole;
}

export async function POST(req: NextRequest) {
    try {
        const { sectionId, sectionHeading, sectionText } = await req.json();

        if (!sectionText) {
            return NextResponse.json(
                { error: "sectionText is required" },
                { status: 400 }
            );
        }

        const prompt = SECTION_TERMS_PROMPT.replace(
            "{heading}",
            sectionHeading || "Section"
        ).trim();
        const content =
            prompt +
            "\n\n" +
            String(sectionText).slice(0, 8000);

        const result = await chatJSON<SectionTermsResult>(
            [{ role: "user", content }],
            { maxTokens: 1024 }
        );

        return NextResponse.json({
            sectionId,
            terms: Array.isArray(result.terms) ? result.terms : [],
            rhetoricalRole: result.rhetoricalRole ?? "background",
        });
    } catch (err) {
        console.error("[section-terms]", err);
        const message = err instanceof Error ? err.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
