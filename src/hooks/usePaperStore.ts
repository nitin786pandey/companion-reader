"use client";
import { useState, useCallback } from "react";
import { StructuredPaper, TermDefinition, PaperTerm, RhetoricalRole } from "@/lib/types";

export interface PaperStore {
    paper: StructuredPaper | null;
    definitions: Record<string, TermDefinition>;
    setPaper: (p: StructuredPaper | null) => void;
    addDefinition: (def: TermDefinition) => void;
    getDefinition: (term: string) => TermDefinition | undefined;
    updateSection: (sectionId: string, data: { terms?: PaperTerm[]; rhetoricalRole?: RhetoricalRole }) => void;
}

// Simple hook-based store (no external state manager needed)
let _paper: StructuredPaper | null = null;
let _definitions: Record<string, TermDefinition> = {};
const _listeners: Set<() => void> = new Set();

function notify() {
    _listeners.forEach((fn) => fn());
}

export function setPaper(p: StructuredPaper | null) {
    _paper = p;
    _definitions = {};
    notify();
}

export function addDefinition(def: TermDefinition) {
    _definitions = { ..._definitions, [def.term.toLowerCase()]: def };
    notify();
}

export function getDefinition(term: string): TermDefinition | undefined {
    return _definitions[term.toLowerCase()];
}

export function getPaper(): StructuredPaper | null {
    return _paper;
}

export function updateSection(
    sectionId: string,
    data: { terms?: PaperTerm[]; rhetoricalRole?: RhetoricalRole }
) {
    if (!_paper) return;
    const idx = _paper.sections.findIndex((s) => s.id === sectionId);
    if (idx < 0) return;
    const sections = [..._paper.sections];
    sections[idx] = { ...sections[idx], ...data };
    _paper = { ..._paper, sections };
    notify();
}

export function usePaperStore(): PaperStore {
    const [, rerender] = useState(0);

    const subscribe = useCallback(() => {
        const fn = () => rerender((n) => n + 1);
        _listeners.add(fn);
        return () => _listeners.delete(fn);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Subscribe on mount
    useState(() => {
        const unsub = subscribe();
        return unsub;
    });

    return {
        paper: _paper,
        definitions: _definitions,
        setPaper,
        addDefinition,
        getDefinition,
        updateSection,
    };
}
