"use client";
import { Group, Panel, Separator } from "react-resizable-panels";

interface DualPaneProps {
    left: React.ReactNode;
    right: React.ReactNode;
}

export default function DualPane({ left, right }: DualPaneProps) {
    return (
        <Group orientation="horizontal" className="h-full w-full flex">
            {/* Left: Paper Renderer */}
            <Panel defaultSize={60} minSize={35} className="overflow-y-auto hide-scrollbar" style={{ background: "var(--bg-main)" }}>
                {left}
            </Panel>

            {/* Resize handle */}
            <Separator
                className="group relative flex items-center justify-center cursor-col-resize z-10"
                style={{ background: "var(--border-subtle)", width: 4, flexShrink: 0 }}
            >
                <div
                    className="w-4 h-10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-0.5"
                    style={{ background: "var(--bg-panel)" }}
                >
                    {[0, 1].map((i) => (
                        <div key={i} className="w-0.5 h-4 rounded-full" style={{ background: "var(--text-muted)" }} />
                    ))}
                </div>
            </Separator>

            {/* Right: Companion Panel */}
            <Panel defaultSize={40} minSize={28} style={{ background: "var(--bg-panel)", borderLeft: "1px solid var(--border-subtle)" }}>
                {right}
            </Panel>
        </Group>
    );
}
