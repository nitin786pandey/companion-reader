"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TermDefinition } from "@/lib/types";
import { addDefinition, getDefinition } from "@/hooks/usePaperStore";

interface TermTooltipProps {
    term: string;
    sectionContext?: string;
    paperTitle?: string;
    children: React.ReactNode;
}

export default function TermTooltip({ term, sectionContext, paperTitle, children }: TermTooltipProps) {
    const [open, setOpen] = useState(false);
    const [def, setDef] = useState<TermDefinition | null>(null);
    const [loading, setLoading] = useState(false);
    const triggerRef = useRef<HTMLSpanElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    const fetchedRef = useRef(false);

    const fetchDef = useCallback(async () => {
        if (fetchedRef.current) return;
        const cached = getDefinition(term);
        if (cached) { setDef(cached); return; }
        fetchedRef.current = true;
        setLoading(true);
        try {
            const res = await fetch("/api/definitions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ term, sectionContext, paperTitle }),
            });
            const data: TermDefinition = await res.json();
            addDefinition(data);
            setDef(data);
        } catch { /* silent */ }
        setLoading(false);
    }, [term, sectionContext, paperTitle]);

    useEffect(() => {
        if (open) fetchDef();
    }, [open, fetchDef]);

    // Close on Escape per WCAG 1.4.13
    useEffect(() => {
        const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, []);

    return (
        <span className="relative inline">
            <span
                ref={triggerRef}
                className="cursor-help border-b border-dashed border-sky-400/60 hover:border-sky-400 transition-colors"
                style={{ borderBottomWidth: "1px" }}
                onMouseEnter={() => setOpen(true)}
                onMouseLeave={(e) => {
                    // Keep open if pointer moves to tooltip
                    const rt = e.relatedTarget as Node;
                    if (tooltipRef.current?.contains(rt)) return;
                    setOpen(false);
                }}
                tabIndex={0}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
            >
                {children}
            </span>

            <AnimatePresence>
                {open && (
                    <motion.div
                        ref={tooltipRef}
                        role="tooltip"
                        className="absolute z-50 left-0 top-full mt-2 w-72 rounded-xl border shadow-xl p-4 text-sm"
                        style={{
                            background: "var(--bg-panel)",
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-main)",
                        }}
                        initial={{ opacity: 0, scale: 0.97, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97, y: -4 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        onMouseLeave={() => setOpen(false)}
                    >
                        <p className="font-semibold mb-1" style={{ color: "#60a5fa" }}>{term}</p>
                        {loading && (
                            <div className="flex gap-1 items-center" style={{ color: "var(--text-muted)" }}>
                                <span className="animate-pulse">Fetching definition…</span>
                            </div>
                        )}
                        {!loading && def && (
                            <>
                                <p className="text-sm leading-relaxed mb-2">{def.definition}</p>
                                {def.firstDefinedIn && (
                                    <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>
                                        First defined in: <span className="italic">{def.firstDefinedIn}</span>
                                    </p>
                                )}
                                {def.relatedTerms?.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {def.relatedTerms.map((rt) => (
                                            <span key={rt} className="rounded-full px-2 py-0.5 text-xs"
                                                style={{ background: "rgba(96,165,250,0.12)", color: "#60a5fa" }}>
                                                {rt}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                        {!loading && !def && <p style={{ color: "var(--text-muted)" }}>No definition available.</p>}
                    </motion.div>
                )}
            </AnimatePresence>
        </span>
    );
}
