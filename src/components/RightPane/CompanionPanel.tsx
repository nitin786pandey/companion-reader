"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, GitBranch, MessageSquare } from "lucide-react";
import { StructuredPaper, PaperSection } from "@/lib/types";
import DefinitionsMode from "./DefinitionsMode";
import SectionMapMode from "./SectionMapMode";
import AskMode from "./AskMode";

type Tab = "definitions" | "map" | "ask";

interface CompanionPanelProps {
    paper: StructuredPaper;
    activeSection: PaperSection | null;
}

const TABS: { id: Tab; icon: React.ReactNode; label: string }[] = [
    { id: "definitions", icon: <BookOpen size={15} />, label: "Definitions" },
    { id: "map", icon: <GitBranch size={15} />, label: "Concept Map" },
    { id: "ask", icon: <MessageSquare size={15} />, label: "Ask" },
];

export default function CompanionPanel({ paper, activeSection }: CompanionPanelProps) {
    const [activeTab, setActiveTab] = useState<Tab>("definitions");

    return (
        <div className="flex flex-col h-full" style={{ background: "var(--bg-panel)" }}>
            {/* Tab bar */}
            <div
                className="flex items-center border-b shrink-0"
                style={{ borderColor: "var(--border-subtle)" }}
            >
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className="relative flex items-center gap-1.5 px-4 py-3 text-xs font-medium transition-colors"
                        style={{
                            color: activeTab === tab.id ? "#60a5fa" : "var(--text-muted)",
                        }}
                    >
                        {tab.icon}
                        {tab.label}
                        {activeTab === tab.id && (
                            <motion.div
                                layoutId="tab-indicator"
                                className="absolute bottom-0 left-0 right-0 h-0.5 bg-sky-400"
                                transition={{ type: "spring", bounce: 0.2, duration: 0.35 }}
                            />
                        )}
                    </button>
                ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-hidden relative">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                        className="h-full"
                    >
                        {activeTab === "definitions" && (
                            <DefinitionsMode activeSection={activeSection} paperTitle={paper.title} />
                        )}
                        {activeTab === "map" && (
                            <SectionMapMode activeSection={activeSection} />
                        )}
                        {activeTab === "ask" && (
                            <AskMode paper={paper} activeSection={activeSection} />
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}
