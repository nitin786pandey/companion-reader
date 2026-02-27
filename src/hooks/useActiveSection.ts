"use client";
import { useState, useEffect, useRef, createContext, useContext } from "react";

interface ActiveSectionCtx {
    activeSectionId: string | null;
    setActiveSectionId: (id: string) => void;
}

export const ActiveSectionContext = createContext<ActiveSectionCtx>({
    activeSectionId: null,
    setActiveSectionId: () => { },
});

export function useActiveSectionContext() {
    return useContext(ActiveSectionContext);
}

/**
 * Hook that monitors which section heading is most prominently visible
 * in the given scroll container (document.getElementById(scrollContainerId)).
 */
export function useActiveSection(sectionIds: string[]) {
    const [activeSectionId, setActiveSectionId] = useState<string | null>(sectionIds[0] ?? null);
    const observerRef = useRef<IntersectionObserver | null>(null);

    useEffect(() => {
        if (sectionIds.length === 0) return;

        const visible = new Map<string, number>();

        observerRef.current = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    visible.set(entry.target.id, entry.intersectionRatio);
                });
                // Pick the section with the highest intersection ratio
                let best: string | null = null;
                let bestRatio = -1;
                visible.forEach((ratio, id) => {
                    if (ratio > bestRatio) {
                        bestRatio = ratio;
                        best = id;
                    }
                });
                if (best) setActiveSectionId(best);
            },
            { threshold: [0, 0.25, 0.5, 0.75, 1], rootMargin: "-10% 0px -60% 0px" }
        );

        sectionIds.forEach((id) => {
            const el = document.getElementById(id);
            if (el) observerRef.current!.observe(el);
        });

        return () => observerRef.current?.disconnect();
    }, [sectionIds.join(",")]);

    return { activeSectionId, setActiveSectionId };
}
