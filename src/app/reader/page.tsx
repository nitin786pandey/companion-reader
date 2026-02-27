"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { usePaperStore, updateSection } from "@/hooks/usePaperStore";
import { PaperSection } from "@/lib/types";
import DualPane from "@/components/DualPane";
import PaperRenderer from "@/components/LeftPane/PaperRenderer";
import CompanionPanel from "@/components/RightPane/CompanionPanel";

export default function ReaderPage() {
    const router = useRouter();
    const { paper } = usePaperStore();
    const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
    const fetchedSectionIds = useRef<Set<string>>(new Set());

    useEffect(() => {
        if (!paper) { router.replace("/"); return; }
        setActiveSectionId((prev) => prev ?? paper.sections[0]?.id ?? null);
    }, [paper, router]);

    const handleActiveSectionChange = useCallback((id: string) => {
        setActiveSectionId(id);
    }, []);

    // On-demand: fetch terms + rhetorical when section scrolls into view and has none
    useEffect(() => {
        if (!paper || !activeSectionId) return;
        const section = paper.sections.find((s) => s.id === activeSectionId);
        if (!section || section.terms.length > 0 || fetchedSectionIds.current.has(activeSectionId))
            return;
        fetchedSectionIds.current.add(activeSectionId);
        const sectionText = section.paragraphs.join("\n\n");
        fetch("/api/section-terms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                sectionId: section.id,
                sectionHeading: section.heading,
                sectionText,
            }),
        })
            .then((r) => r.json())
            .then((data) => {
                if (data.terms || data.rhetoricalRole) {
                    updateSection(section.id, {
                        terms: data.terms ?? [],
                        rhetoricalRole: data.rhetoricalRole ?? "background",
                    });
                }
            })
            .catch(() => {});
    }, [paper, activeSectionId]);

    const activeSection =
        paper && activeSectionId
            ? paper.sections.find((s) => s.id === activeSectionId) ?? null
            : null;

    if (!paper) return (
        <div className="flex items-center justify-center h-screen" style={{ background: "var(--bg-main)" }}>
            <div className="w-6 h-6 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
        </div>
    );

    return (
        <div className="h-screen w-screen overflow-hidden">
            <DualPane
                left={<PaperRenderer paper={paper} onActiveSectionChange={handleActiveSectionChange} />}
                right={<CompanionPanel paper={paper} activeSection={activeSection} />}
            />
        </div>
    );
}
