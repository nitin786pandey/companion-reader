"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PaperSection, TermDefinition } from "@/lib/types";
import { getDefinition, addDefinition, updateSection } from "@/hooks/usePaperStore";

interface DefinitionsModeProps {
    activeSection: PaperSection | null;
    paperTitle: string;
}

export default function DefinitionsMode({ activeSection, paperTitle }: DefinitionsModeProps) {
    const [termDefs, setTermDefs] = useState<Record<string, TermDefinition>>({});
    const [loading, setLoading] = useState(false);
    const fetchedSectionIds = useRef<Set<string>>(new Set());

    useEffect(() => {
        if (!activeSection) return;

        // On-demand: fetch terms + rhetorical role when section has none
        const needsTerms =
            activeSection.terms.length === 0 &&
            !fetchedSectionIds.current.has(activeSection.id);

        if (needsTerms) {
            fetchedSectionIds.current.add(activeSection.id);
            setLoading(true);
            const sectionText = activeSection.paragraphs.join("\n\n");
            fetch("/api/section-terms", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    sectionId: activeSection.id,
                    sectionHeading: activeSection.heading,
                    sectionText,
                }),
            })
                .then((r) => r.json())
                .then((data) => {
                    if (data.terms || data.rhetoricalRole) {
                        updateSection(activeSection.id, {
                            terms: data.terms ?? [],
                            rhetoricalRole: data.rhetoricalRole ?? "background",
                        });
                    }
                })
                .catch(() => {})
                .finally(() => setLoading(false));
            return;
        }

        const termList = activeSection.terms;
        if (!termList.length) return;

        // Batch fetch definitions for uncached terms
        const pending = termList.filter((t) => !getDefinition(t.term));
        if (pending.length === 0) {
            const cached: Record<string, TermDefinition> = {};
            termList.forEach((t) => {
                const d = getDefinition(t.term);
                if (d) cached[t.term] = d;
            });
            setTermDefs(cached);
            return;
        }

        setLoading(true);
        Promise.all(
            pending.map((t) =>
                fetch("/api/definitions", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        term: t.term,
                        sectionContext: activeSection.paragraphs[0],
                        paperTitle,
                    }),
                }).then((r) => r.json() as Promise<TermDefinition>)
            )
        ).then((defs) => {
            defs.forEach((d) => { if (d.term) addDefinition(d); });
            const all: Record<string, TermDefinition> = {};
            termList.forEach((t) => {
                const d = getDefinition(t.term);
                if (d) all[t.term] = d;
            });
            setTermDefs(all);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [activeSection?.id, activeSection?.terms.length]);

    const scrollToTerm = (term: string) => {
        // Scroll to first occurrence in the left pane
        const els = document.querySelectorAll<HTMLElement>(`[data-term="${term.toLowerCase()}"]`);
        if (els.length > 0) {
            els[0].scrollIntoView({ behavior: "smooth", block: "center" });
        }
    };

    if (!activeSection) return (
        <div className="flex items-center justify-center h-32 text-sm" style={{ color: "var(--text-muted)" }}>
            Load a paper to see definitions.
        </div>
    );

    const terms = activeSection.terms;

    return (
        <div className="h-full overflow-y-auto hide-scrollbar p-4">
            <p className="text-xs uppercase tracking-widest mb-4 font-medium" style={{ color: "var(--text-muted)" }}>
                {activeSection.heading}
            </p>

            {loading && (
                <div className="space-y-3">
                    {terms.slice(0, 4).map((_, i) => (
                        <div key={i} className="animate-pulse rounded-lg p-3" style={{ background: "var(--border-subtle)", height: 70 }} />
                    ))}
                </div>
            )}

            {!loading && terms.length === 0 && (
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>No terms identified in this section.</p>
            )}

            <AnimatePresence mode="popLayout">
                {!loading && terms.map((t, i) => {
                    const def = termDefs[t.term];
                    return (
                        <motion.div
                            key={t.term}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ delay: i * 0.04, duration: 0.3 }}
                            className="mb-3 rounded-xl p-3 border cursor-pointer hover:border-sky-500/40 transition-colors"
                            style={{ borderColor: "var(--border-subtle)", background: "var(--bg-main)" }}
                            onClick={() => scrollToTerm(t.term)}
                        >
                            <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold text-sm" style={{ color: "#60a5fa" }}>{t.term}</span>
                                {t.firstMention && (
                                    <span className="text-[10px] border rounded-full px-2 py-0.5" style={{ borderColor: "#60a5fa44", color: "#60a5fa" }}>
                                        First mention
                                    </span>
                                )}
                            </div>
                            {def ? (
                                <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>{def.definition}</p>
                            ) : (
                                <p className="text-xs" style={{ color: "var(--border-subtle)" }}>—</p>
                            )}
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}
