"use client";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send } from "lucide-react";
import { StructuredPaper, PaperSection } from "@/lib/types";

interface Message {
    role: "user" | "assistant";
    content: string;
}

interface AskModeProps {
    paper: StructuredPaper;
    activeSection: PaperSection | null;
}

const SUGGESTED_QUESTIONS = [
    "What is the main contribution of this paper?",
    "What methodology did the authors use?",
    "What were the key results or findings?",
    "What are the limitations acknowledged by the authors?",
    "How does this compare to prior work?",
];

export default function AskMode({ paper, activeSection }: AskModeProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const endRef = useRef<HTMLDivElement>(null);

    const paperContext = paper.sections
        .map((s) => `[${s.heading}]: ${s.paragraphs.join(" ")}`)
        .join("\n\n")
        .slice(0, 8000);

    const ask = async (question: string) => {
        if (!question.trim() || loading) return;
        const newMessages: Message[] = [...messages, { role: "user", content: question }];
        setMessages(newMessages);
        setInput("");
        setLoading(true);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

        try {
            const res = await fetch("/api/ask", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    question,
                    paperContext,
                    activeSectionText: activeSection?.paragraphs.join(" ") ?? "",
                }),
            });
            const { answer } = await res.json();
            setMessages([...newMessages, { role: "assistant", content: answer }]);
        } catch {
            setMessages([...newMessages, { role: "assistant", content: "Sorry, I couldn't reach the server. Please try again." }]);
        }
        setLoading(false);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    };

    return (
        <div className="flex flex-col h-full">
            {/* Suggested questions */}
            {messages.length === 0 && (
                <div className="p-4">
                    <p className="text-xs uppercase tracking-widest mb-3 font-medium" style={{ color: "var(--text-muted)" }}>Suggested</p>
                    <div className="flex flex-col gap-2">
                        {SUGGESTED_QUESTIONS.map((q) => (
                            <button
                                key={q}
                                onClick={() => ask(q)}
                                className="text-left text-sm px-3 py-2 rounded-lg border transition-colors hover:border-sky-500/50"
                                style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)", background: "var(--bg-main)" }}
                            >
                                {q}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto hide-scrollbar px-4 py-2 space-y-4">
                <AnimatePresence>
                    {messages.map((m, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                            <div
                                className="max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed"
                                style={
                                    m.role === "user"
                                        ? { background: "rgba(14,165,233,0.15)", color: "var(--text-main)" }
                                        : { background: "var(--bg-main)", border: "1px solid var(--border-subtle)", color: "var(--text-main)" }
                                }
                            >
                                {m.content}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
                {loading && (
                    <div className="flex justify-start">
                        <div className="rounded-xl px-4 py-3" style={{ background: "var(--bg-main)", border: "1px solid var(--border-subtle)" }}>
                            <span className="flex gap-1">
                                {[0, 1, 2].map((i) => (
                                    <span key={i} className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: `${i * 0.12}s` }} />
                                ))}
                            </span>
                        </div>
                    </div>
                )}
                <div ref={endRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                <form
                    onSubmit={(e) => { e.preventDefault(); ask(input); }}
                    className="flex gap-2"
                >
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask anything about the paper…"
                        className="flex-1 text-sm px-3 py-2 rounded-lg border outline-none focus:border-sky-500 transition-colors"
                        style={{ borderColor: "var(--border-subtle)", background: "var(--bg-main)", color: "var(--text-main)" }}
                    />
                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="p-2 rounded-lg bg-sky-500 text-white disabled:opacity-40 transition-opacity"
                    >
                        <Send size={16} />
                    </button>
                </form>
            </div>
        </div>
    );
}
