"use client";
import { RhetoricalRole } from "@/lib/types";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

const ROLE_CONFIG: Record<RhetoricalRole, { color: string; label: string }> = {
    background: { color: "#60a5fa", label: "Background" },
    objective: { color: "#fbbf24", label: "Objective" },
    method: { color: "#34d399", label: "Method" },
    result: { color: "#f87171", label: "Result" },
    discussion: { color: "#a78bfa", label: "Discussion" },
    conclusion: { color: "#f472b6", label: "Conclusion" },
};

interface MarginDotsProps {
    role: RhetoricalRole;
    sectionId: string;
}

export default function MarginDots({ role, sectionId }: MarginDotsProps) {
    const [hovered, setHovered] = useState(false);
    const config = ROLE_CONFIG[role] ?? { color: "#94a3b8", label: role };

    return (
        <div
            className="absolute -left-8 top-2 flex items-center gap-1 cursor-default select-none"
            style={{ width: 20 }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            aria-label={`Section role: ${config.label}`}
        >
            <motion.div
                style={{ backgroundColor: config.color }}
                className="rounded-full"
                initial={{ width: 8, height: 8, opacity: 0.45 }}
                animate={{ width: hovered ? 10 : 8, height: hovered ? 10 : 8, opacity: hovered ? 1 : 0.45 }}
                transition={{ duration: 0.2 }}
            />
            <AnimatePresence>
                {hovered && (
                    <motion.span
                        initial={{ opacity: 0, x: -4 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -4 }}
                        transition={{ duration: 0.15 }}
                        className="text-[10px] font-medium whitespace-nowrap"
                        style={{ color: config.color }}
                    >
                        {config.label}
                    </motion.span>
                )}
            </AnimatePresence>
        </div>
    );
}
