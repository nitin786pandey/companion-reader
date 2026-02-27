"use client";
import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { StructuredPaper } from "@/lib/types";
import { useActiveSection, ActiveSectionContext } from "@/hooks/useActiveSection";
import MarginDots from "./MarginDots";
import InlineTerms from "./InlineTerms";

interface PaperRendererProps {
    paper: StructuredPaper;
    onActiveSectionChange?: (id: string) => void;
}

const container = {
    hidden: {},
    show: { transition: { staggerChildren: 0.06 } },
};
const item = {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
};

export default function PaperRenderer({ paper, onActiveSectionChange }: PaperRendererProps) {
    const sectionIds = useMemo(() => paper.sections.map((s) => s.id), [paper]);
    const { activeSectionId, setActiveSectionId } = useActiveSection(sectionIds);

    useEffect(() => {
        if (activeSectionId) onActiveSectionChange?.(activeSectionId);
    }, [activeSectionId, onActiveSectionChange]);

    const paperContext = useMemo(
        () => paper.sections.map((s) => `[${s.heading}]: ${s.paragraphs.join(" ")}`).join("\n\n"),
        [paper]
    );

    return (
        <ActiveSectionContext.Provider value={{ activeSectionId, setActiveSectionId }}>
            <motion.article
                variants={container}
                initial="hidden"
                animate="show"
                className="px-16 py-12 max-w-3xl mx-auto paper-body relative"
            >
                {/* Title block */}
                <motion.header variants={item} className="mb-10 border-b pb-8" style={{ borderColor: "var(--border-subtle)" }}>
                    <h1 className="text-3xl font-bold leading-tight mb-4" style={{ fontFamily: "var(--font-serif)", color: "var(--text-main)" }}>
                        {paper.title}
                    </h1>
                    {paper.authors.length > 0 && (
                        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                            {paper.authors.join(", ")}
                        </p>
                    )}
                </motion.header>

                {/* Abstract */}
                {paper.abstract && (
                    <motion.section variants={item} className="mb-10">
                        <h2 className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "var(--text-muted)" }}>Abstract</h2>
                        <p className="text-base leading-relaxed italic" style={{ color: "var(--text-muted)" }}>
                            {paper.abstract}
                        </p>
                    </motion.section>
                )}

                <div className="w-8 h-px mb-10 ml-0" style={{ background: "var(--border-subtle)" }} />

                {/* Sections */}
                {paper.sections.map((section) => (
                    <motion.section
                        key={section.id}
                        id={section.id}
                        variants={item}
                        className="mb-12 relative pl-2"
                    >
                        {/* Margin dot for rhetorical role */}
                        <MarginDots role={section.rhetoricalRole} sectionId={section.id} />

                        {/* Heading */}
                        {section.level === 1 ? (
                            <h2 className="text-2xl font-semibold mb-4 mt-2" style={{ fontFamily: "var(--font-serif)", color: "var(--text-main)" }}>
                                {section.heading}
                            </h2>
                        ) : (
                            <h3 className="text-lg font-semibold mb-3 mt-2" style={{ fontFamily: "var(--font-serif)", color: "var(--text-main)" }}>
                                {section.heading}
                            </h3>
                        )}

                        {/* Paragraphs with inline term highlighting */}
                        {section.paragraphs.map((para, i) => (
                            <p key={i} className="mb-5 text-base leading-relaxed" style={{ color: "var(--text-main)" }}>
                                <InlineTerms
                                    text={para}
                                    terms={section.terms}
                                    sectionContext={para}
                                    paperTitle={paper.title}
                                />
                            </p>
                        ))}
                    </motion.section>
                ))}
            </motion.article>
        </ActiveSectionContext.Provider>
    );
}
