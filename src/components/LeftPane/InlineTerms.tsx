"use client";
import { PaperTerm } from "@/lib/types";
import TermTooltip from "./TermTooltip";

interface InlineTermsProps {
    text: string;
    terms: PaperTerm[];
    sectionContext?: string;
    paperTitle?: string;
}

function escapedRegex(str: string) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default function InlineTerms({ text, terms, sectionContext, paperTitle }: InlineTermsProps) {
    if (!terms || terms.length === 0) return <>{text}</>;

    // Sort by length desc so longer terms match first
    const sorted = [...terms].sort((a, b) => b.term.length - a.term.length);
    const pattern = sorted.map((t) => escapedRegex(t.term)).join("|");
    const regex = new RegExp(`(${pattern})`, "gi");

    const parts = text.split(regex);

    return (
        <>
            {parts.map((part, i) => {
                const matchedTerm = sorted.find((t) => t.term.toLowerCase() === part.toLowerCase());
                if (matchedTerm) {
                    return (
                        <TermTooltip key={i} term={matchedTerm.term} sectionContext={sectionContext} paperTitle={paperTitle}>
                            {part}
                        </TermTooltip>
                    );
                }
                return <span key={i}>{part}</span>;
            })}
        </>
    );
}
