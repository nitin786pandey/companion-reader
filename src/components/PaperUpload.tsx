"use client";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Upload, Link, ArrowRight, BookOpenCheck } from "lucide-react";
import { StructuredPaper } from "@/lib/types";
import { setPaper } from "@/hooks/usePaperStore";

type InputMode = "upload" | "url";

export default function PaperUpload() {
    const router = useRouter();
    const [mode, setMode] = useState<InputMode>("url");
    const [url, setUrl] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [dragging, setDragging] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async () => {
        if (loading) return;
        setError(null);
        setLoading(true);

        const formData = new FormData();
        if (mode === "url") {
            if (!url.trim()) { setError("Enter an arXiv URL or ID."); setLoading(false); return; }
            formData.append("arxivId", url.trim());
        } else {
            if (!file) { setError("Please select a PDF file."); setLoading(false); return; }
            formData.append("file", file);
        }

        try {
            const res = await fetch("/api/ingest", { method: "POST", body: formData });
            const data: StructuredPaper & { error?: string } = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || "Failed to ingest paper");
            setPaper(data);
            router.push("/reader");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    const onDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        const dropped = e.dataTransfer.files[0];
        if (dropped?.type === "application/pdf") { setFile(dropped); setMode("upload"); }
        else setError("Please drop a PDF file.");
    }, []);

    const EXAMPLE_IDS = ["2301.07041", "1706.03762", "2303.08774"];

    return (
        <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden" style={{ background: "var(--bg-main)" }}>
            {/* Background subtle gradient */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(14,165,233,0.06) 0%, transparent 70%)" }}
            />

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 w-full max-w-xl px-6"
            >
                {/* Header */}
                <div className="text-center mb-12">
                    <div className="flex items-center justify-center gap-2 mb-5">
                        <BookOpenCheck size={28} style={{ color: "#60a5fa" }} />
                    </div>
                    <h1 className="text-4xl font-bold mb-3" style={{ fontFamily: "var(--font-serif)", color: "var(--text-main)" }}>
                        Companion Reader
                    </h1>
                    <p className="text-sm leading-relaxed max-w-sm mx-auto" style={{ color: "var(--text-muted)" }}>
                        A refined reading instrument for research papers. Definitions, concept maps, and a paper-grounded assistant — all in one pane.
                    </p>
                </div>

                {/* Mode switcher */}
                <div
                    className="flex rounded-xl p-1 mb-5 w-fit mx-auto"
                    style={{ background: "var(--border-subtle)" }}
                >
                    {(["url", "upload"] as const).map((m) => (
                        <button
                            key={m}
                            onClick={() => setMode(m)}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                            style={{
                                background: mode === m ? "var(--bg-panel)" : "transparent",
                                color: mode === m ? "var(--text-main)" : "var(--text-muted)",
                                boxShadow: mode === m ? "0 1px 3px rgba(0,0,0,0.15)" : "none",
                            }}
                        >
                            {m === "url" ? <><Link size={14} /> arXiv URL / ID</> : <><Upload size={14} /> Upload PDF</>}
                        </button>
                    ))}
                </div>

                {/* Input area */}
                <div
                    className="rounded-2xl p-6 mb-4 border"
                    style={{ background: "var(--bg-panel)", borderColor: "var(--border-subtle)" }}
                >
                    {mode === "url" ? (
                        <div>
                            <label className="block text-xs font-medium mb-2" style={{ color: "var(--text-muted)" }}>
                                arXiv URL or paper ID
                            </label>
                            <input
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                                placeholder="e.g. 1706.03762 or https://arxiv.org/abs/..."
                                className="w-full px-4 py-3 rounded-lg border text-sm outline-none focus:border-sky-500 transition-colors"
                                style={{ borderColor: "var(--border-subtle)", background: "var(--bg-main)", color: "var(--text-main)" }}
                            />
                            <div className="mt-3 flex flex-wrap gap-2">
                                <span className="text-xs" style={{ color: "var(--text-muted)" }}>Try:</span>
                                {EXAMPLE_IDS.map((id) => (
                                    <button
                                        key={id}
                                        onClick={() => setUrl(id)}
                                        className="text-xs px-2 py-1 rounded-md border transition-colors hover:border-sky-500/50"
                                        style={{ borderColor: "var(--border-subtle)", color: "#60a5fa" }}
                                    >
                                        {id}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div
                            onDrop={onDrop}
                            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                            onDragLeave={() => setDragging(false)}
                            className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors"
                            style={{ borderColor: dragging ? "#60a5fa" : "var(--border-subtle)", background: dragging ? "rgba(96,165,250,0.05)" : "transparent" }}
                            onClick={() => document.getElementById("pdf-input")?.click()}
                        >
                            <Upload size={24} className="mx-auto mb-3" style={{ color: "var(--text-muted)" }} />
                            {file ? (
                                <p className="text-sm font-medium" style={{ color: "var(--text-main)" }}>{file.name}</p>
                            ) : (
                                <>
                                    <p className="text-sm mb-1" style={{ color: "var(--text-main)" }}>Drop your PDF here</p>
                                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>or click to browse</p>
                                </>
                            )}
                            <input id="pdf-input" type="file" accept="application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                        </div>
                    )}
                </div>

                {/* Error */}
                {error && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-red-400 text-center mb-3">
                        {error}
                    </motion.p>
                )}

                {/* Submit */}
                <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
                    style={{ background: "#0ea5e9", color: "#fff" }}
                >
                    {loading ? (
                        <>
                            <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                            Processing paper…
                        </>
                    ) : (
                        <>Open with Companion <ArrowRight size={16} /></>
                    )}
                </button>
            </motion.div>
        </div>
    );
}
