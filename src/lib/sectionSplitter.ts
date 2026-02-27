/**
 * Splits paper text into sections using outline from LLM.
 * Finds each section's marker in the text and extracts content between markers.
 */
export interface OutlineSection {
    id: string;
    heading: string;
    level: number;
    marker: string;
}

export interface SectionChunk {
    id: string;
    heading: string;
    level: number;
    content: string;
}

/**
 * Locate marker in text. Tries exact match, then normalized (extra spaces, newlines).
 * Returns the start index of the section content (after the marker line).
 */
function escapeRegex(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMarkerStart(text: string, marker: string): number | null {
    const normalized = text.replace(/\r\n/g, "\n");
    const markerNorm = escapeRegex(marker.trim()).replace(/\\s+/g, "\\s+");
    const regex = new RegExp(`(${markerNorm})\\s*`, "i");
    const match = normalized.match(regex);
    if (!match) return null;
    const idx = normalized.indexOf(match[0]);
    if (idx < 0) return null;
    return idx + match[0].length;
}

/**
 * Split body text into sections using the outline.
 * Falls back to whole body as single section if markers can't be found.
 */
export function splitByOutline(
    bodyText: string,
    sections: OutlineSection[]
): SectionChunk[] {
    if (!sections.length) return [];

    const normalized = bodyText.replace(/\r\n/g, "\n");
    const chunks: SectionChunk[] = [];
    let prevEnd = 0;

    for (let i = 0; i < sections.length; i++) {
        const sec = sections[i];
        const start = findMarkerStart(
            i === 0 ? normalized : normalized.slice(prevEnd),
            sec.marker
        );

        if (start == null) {
            // Try matching just the heading
            const headingStart = findMarkerStart(
                i === 0 ? normalized : normalized.slice(prevEnd),
                sec.heading
            );
            if (headingStart != null) {
                const absStart = i === 0 ? headingStart : prevEnd + headingStart;
                const nextSec = sections[i + 1];
                let absEnd = normalized.length;
                if (nextSec) {
                    const nextStart = findMarkerStart(
                        normalized.slice(absStart),
                        nextSec.marker
                    );
                    if (nextStart != null) absEnd = absStart + nextStart;
                    else {
                        const nextHeading = findMarkerStart(
                            normalized.slice(absStart),
                            nextSec.heading
                        );
                        if (nextHeading != null) absEnd = absStart + nextHeading;
                    }
                }
                chunks.push({
                    id: sec.id,
                    heading: sec.heading,
                    level: sec.level,
                    content: normalized.slice(absStart, absEnd).trim(),
                });
                prevEnd = absEnd;
                continue;
            }
            // Skip this section if we can't find it
            continue;
        }

        const absStart = i === 0 ? start : prevEnd + start;
        let absEnd = normalized.length;

        if (i + 1 < sections.length) {
            const next = sections[i + 1];
            const nextStart = findMarkerStart(normalized.slice(absStart), next.marker);
            if (nextStart != null) absEnd = absStart + nextStart;
            else {
                const nextHeading = findMarkerStart(
                    normalized.slice(absStart),
                    next.heading
                );
                if (nextHeading != null) absEnd = absStart + nextHeading;
            }
        }

        chunks.push({
            id: sec.id,
            heading: sec.heading,
            level: sec.level,
            content: normalized.slice(absStart, absEnd).trim(),
        });
        prevEnd = absEnd;
    }

    return chunks;
}

/**
 * Heuristic split when outline fails. Looks for numbered section headers.
 */
export function heuristicSplit(bodyText: string): SectionChunk[] {
    const lines = bodyText.split(/\n/);
    const chunks: SectionChunk[] = [];
    const sectionStart = /^\s*(\d+)\s*[\.\)]\s*(.+)$/;
    const commonHeaders = [
        "introduction",
        "related work",
        "background",
        "method",
        "methods",
        "approach",
        "experiments",
        "results",
        "discussion",
        "conclusion",
        "abstract",
    ];

    let currentId = 0;
    let currentStart = 0;
    let currentHeading = "Introduction";

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const numMatch = line.match(sectionStart);
        const looksLikeHeader =
            numMatch ||
            (line.length < 60 &&
                commonHeaders.some((h) => line.toLowerCase().trim().startsWith(h)));

        if (looksLikeHeader && i > 0) {
            if (currentId > 0) {
                const content = lines
                    .slice(currentStart, i)
                    .join("\n")
                    .trim();
                if (content.length > 50) {
                    chunks.push({
                        id: `s${chunks.length + 1}`,
                        heading: currentHeading,
                        level: 1,
                        content,
                    });
                }
            }
            currentStart = i;
            currentHeading = numMatch ? numMatch[2].trim() : line.trim();
            currentId++;
        }
    }

    if (currentStart < lines.length) {
        const content = lines.slice(currentStart).join("\n").trim();
        if (content.length > 50) {
            chunks.push({
                id: `s${chunks.length + 1}`,
                heading: currentHeading,
                level: 1,
                content,
            });
        }
    }

    if (chunks.length === 0 && bodyText.trim().length > 100) {
        return [{ id: "s1", heading: "Body", level: 1, content: bodyText.trim() }];
    }
    return chunks;
}
