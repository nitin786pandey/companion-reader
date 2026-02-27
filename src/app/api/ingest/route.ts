import { NextRequest, NextResponse } from "next/server";
import { chatJSON } from "@/lib/llm";
import { parsePdfBuffer } from "@/lib/parser";
import {
    INGEST_PROMPT,
    METADATA_PROMPT,
    OUTLINE_PROMPT,
    SECTION_STRUCTURE_PROMPT,
} from "@/lib/prompts";
import { splitByOutline, heuristicSplit, type SectionChunk } from "@/lib/sectionSplitter";
import { StructuredPaper, PaperSection, RhetoricalRole } from "@/lib/types";

export const maxDuration = 60;

const MAX_CHARS = 100_000;
const METADATA_CHARS = 5_000;

interface Metadata {
    title: string;
    authors: string[];
    abstract: string;
}

interface Outline {
    sections: Array<{ id: string; heading: string; level: number; marker: string }>;
}

interface SectionStructure {
    heading: string;
    level: number;
    paragraphs: string[];
}

/** Build paper from chunked flow: metadata + parallel section structure calls. */
async function ingestChunked(rawText: string): Promise<StructuredPaper> {
    const truncated =
        rawText.length > MAX_CHARS
            ? rawText.slice(0, MAX_CHARS) + "\n[...text truncated for processing...]"
            : rawText;
    const preamble = truncated.slice(0, METADATA_CHARS);

    // 1. Metadata (small, fast)
    const metadata = await chatJSON<Metadata>(
        [{ role: "user", content: METADATA_PROMPT + "\n\n" + preamble }],
        { maxTokens: 1024 }
    );

    // 2. Outline (full text, small output)
    let chunks: SectionChunk[] = [];
    try {
        const outline = await chatJSON<Outline>(
            [{ role: "user", content: OUTLINE_PROMPT + "\n\n" + truncated }],
            { maxTokens: 1500 }
        );
        if (outline.sections?.length) {
            chunks = splitByOutline(truncated, outline.sections);
        }
    } catch {
        // Outline failed; use heuristic
    }
    if (chunks.length === 0) {
        chunks = heuristicSplit(truncated);
    }

    // 3. Parallel section calls (structure only; terms + rhetorical deferred to on-demand)
    const sectionResults = await Promise.all(
        chunks.map(async (chunk) => {
            const limit = 8000;
            const content =
                chunk.content.length > limit
                    ? chunk.content.slice(0, limit) + "\n[...section truncated...]"
                    : chunk.content;
            const struct = await chatJSON<SectionStructure>(
                [
                    {
                        role: "user",
                        content: SECTION_STRUCTURE_PROMPT + "\n\n" + content,
                    },
                ],
                { maxTokens: 4096 }
            );
            return {
                id: chunk.id,
                heading: struct.heading ?? chunk.heading,
                level: struct.level ?? chunk.level,
                paragraphs: Array.isArray(struct.paragraphs)
                    ? struct.paragraphs
                    : [chunk.content],
                terms: [] as Array<{ term: string; firstMention: boolean }>,
                rhetoricalRole: "background" as RhetoricalRole,
            } satisfies PaperSection;
        })
    );

    return {
        title: metadata.title || "Untitled",
        authors: Array.isArray(metadata.authors) ? metadata.authors : [],
        abstract: metadata.abstract || "",
        sections: sectionResults,
        figures: [],
    };
}

/** Fallback: single full-paper call when chunking produces no usable sections. */
async function ingestFull(rawText: string): Promise<StructuredPaper> {
    const truncated =
        rawText.length > MAX_CHARS
            ? rawText.slice(0, MAX_CHARS) + "\n[...text truncated for processing...]"
            : rawText;

    return chatJSON<StructuredPaper>(
        [{ role: "user", content: INGEST_PROMPT + "\n\n" + truncated }],
        { maxTokens: 16000 }
    );
}

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get("file") as File | null;
        const arxivId = formData.get("arxivId") as string | null;

        let rawText = "";

        if (file) {
            const buffer = Buffer.from(await file.arrayBuffer());
            rawText = await parsePdfBuffer(buffer);
        } else if (arxivId) {
            const id = arxivId
                .replace(/.*arxiv\.org\/(abs|pdf)\//, "")
                .replace(/\.pdf$/, "");
            const pdfUrl = `https://arxiv.org/pdf/${id}.pdf`;
            const pdfRes = await fetch(pdfUrl);
            if (!pdfRes.ok)
                throw new Error(`Could not fetch arXiv paper: ${pdfRes.statusText}`);
            const buffer = Buffer.from(await pdfRes.arrayBuffer());
            rawText = await parsePdfBuffer(buffer);
        } else {
            return NextResponse.json(
                { error: "Provide a PDF file or arXiv ID" },
                { status: 400 }
            );
        }

        if (!rawText || rawText.trim().length < 100) {
            return NextResponse.json(
                { error: "Could not extract text from the PDF" },
                { status: 422 }
            );
        }

        let paper: StructuredPaper;
        try {
            paper = await ingestChunked(rawText);
            if (paper.sections.length === 0) {
                paper = await ingestFull(rawText);
            }
        } catch {
            paper = await ingestFull(rawText);
        }

        return NextResponse.json(paper);
    } catch (err) {
        console.error("[ingest]", err);
        const message = err instanceof Error ? err.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
