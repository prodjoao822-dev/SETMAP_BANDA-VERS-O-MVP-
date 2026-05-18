import { createFileRoute, useParams } from "@tanstack/react-router";
import { dynamicMeta } from "@/lib/mock-data";
import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Music2, Activity, Eye, EyeOff, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/view/$token")({
  head: () => ({ meta: [{ title: "Arranjo — Setmap Band" }] }),
  component: ViewPage,
});

interface CompactBlock {
  ty: string;
  l?: string;
  ly?: string[];
  ch?: string;
  n?: string;
  bpm: number;
  k: string;
  bar: number;
  dyn: string;
  in?: Record<string, string>;
}

interface ShareData {
  v: number;
  t: string;
  a: string;
  k: string;
  b: number;
  bl: CompactBlock[];
}

type ValidDynamic = "quiet" | "soft" | "mid" | "strong" | "peak";
const VALID_DYNAMICS: ValidDynamic[] = ["quiet", "soft", "mid", "strong", "peak"];
const VALID_TYPES = ["INTRO","VERSE","PRE","CHORUS","BRIDGE","MINISTRAÇÃO","INSTRUMENTAL","OUTRO"] as const;
type ValidType = typeof VALID_TYPES[number];

function decodeToken(token: string): ShareData | null {
  try {
    const json = decodeURIComponent(escape(atob(token)));
    const data = JSON.parse(json) as ShareData;
    if (!data.v || !data.t || !Array.isArray(data.bl)) return null;
    return data;
  } catch {
    return null;
  }
}

function ViewPage() {
  const { token } = useParams({ from: "/view/$token" });
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [showChords, setShowChords] = useState(true);

  const data = useMemo(() => decodeToken(token), [token]);

  const blocks = useMemo(() => {
    if (!data) return [];
    return data.bl.map((b, i) => ({
      id: `b${i}`,
      type: (VALID_TYPES.includes(b.ty as ValidType) ? b.ty : "VERSE") as ValidType,
      label: b.l,
      lyrics: b.ly ?? [],
      chords: b.ch,
      note: b.n,
      bpm: b.bpm,
      key: b.k,
      bars: b.bar,
      dynamic: (VALID_DYNAMICS.includes(b.dyn as ValidDynamic) ? b.dyn : "mid") as ValidDynamic,
      instrumentNotes: b.in,
    }));
  }, [data]);

  const goNext = useCallback(() => setCurrentIdx(i => Math.min(i + 1, blocks.length - 1)), [blocks.length]);
  const goPrev = useCallback(() => setCurrentIdx(i => Math.max(i - 1, 0)), []);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); goNext(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
      else if (e.key === "c" || e.key === "C") setShowChords(c => !c);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function resetTimer() {
      setShowControls(true);
      clearTimeout(timer);
      timer = setTimeout(() => setShowControls(false), 5000);
    }
    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("click", resetTimer);
    resetTimer();
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("click", resetTimer);
    };
  }, []);

  if (!data) {
    return (
      <div className="fixed inset-0 bg-[#050508] text-white flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <AlertTriangle className="size-12 text-white/20 mx-auto mb-4" />
          <p className="text-white/60 font-medium mb-2">Link inválido ou expirado</p>
          <p className="text-white/30 text-sm mb-6">
            O link de compartilhamento pode estar corrompido ou incompleto.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/20 text-sm hover:bg-white/10 transition"
          >
            Acessar SETMAP BAND
          </a>
        </div>
      </div>
    );
  }

  if (blocks.length === 0) {
    return (
      <div className="fixed inset-0 bg-[#050508] text-white flex items-center justify-center">
        <div className="text-center">
          <Music2 className="size-12 text-white/10 mx-auto mb-4" />
          <p className="text-white/40">Este arranjo não possui blocos.</p>
        </div>
      </div>
    );
  }

  const block = blocks[currentIdx];
  const meta = dynamicMeta[block.dynamic];
  const nextBlock = blocks[currentIdx + 1];
  const progress = ((currentIdx + 1) / blocks.length) * 100;

  return (
    <div className="fixed inset-0 bg-[#050508] text-white flex flex-col z-50 select-none overflow-hidden">

      {/* Viewer badge */}
      <div className="fixed top-3 right-4 z-20">
        <span className="text-[9px] font-mono text-white/20 px-2 py-1 rounded-full bg-white/5 border border-white/8 tracking-widest uppercase">
          visualização
        </span>
      </div>

      {/* Dynamic stripe */}
      <motion.div
        key={block.dynamic}
        animate={{ opacity: 0.8 }}
        className={`fixed left-0 top-0 bottom-0 w-1 ${meta.bar}`}
      />

      {/* Progress */}
      <div className="fixed top-0 left-1 right-0 h-0.5 bg-white/5">
        <motion.div
          className={`h-full ${meta.bar}`}
          animate={{ width: `${progress}%` }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
      </div>

      {/* Header */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={showControls ? "" : "pointer-events-none"}
      >
        <header className="h-14 flex items-center justify-between px-6 md:px-10 border-b border-white/6 bg-black/30 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-6 rounded bg-gradient-to-br from-brand-royal to-brand-cyan grid place-items-center shrink-0">
                <Music2 className="size-3 text-white" />
              </div>
              <span className="font-bold text-sm truncate">{data.t}</span>
              {data.a && <span className="text-white/30 text-xs hidden sm:block truncate">— {data.a}</span>}
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-white/40 shrink-0">
            <span className="font-mono hidden sm:block">{block.key} · {block.bpm} BPM</span>
            <button
              onClick={() => setShowChords(c => !c)}
              className="flex items-center gap-1 hover:text-white/70 transition"
              title="Mostrar/ocultar cifra (C)"
            >
              {showChords ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
              <span className="hidden sm:inline">Cifra</span>
            </button>
          </div>
        </header>
      </motion.div>

      {/* Block badge */}
      <AnimatePresence mode="wait">
        <motion.div
          key={block.id + "-badge"}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.2 }}
          className="flex justify-center pt-6 pb-0"
        >
          <div className={`inline-flex items-center gap-2.5 px-5 py-2 rounded-full text-xs font-bold tracking-widest uppercase ${meta.bg} ${meta.text} border border-white/10`}>
            <span className={`size-1.5 rounded-full ${meta.bar} animate-pulse`} />
            {block.label || block.type}
            <span className="text-white/20">·</span>
            <span className="font-mono">{block.bars} comp.</span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Metadata */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0.3 }}
        className="flex justify-center gap-6 pt-3 pb-1"
      >
        <div className="flex items-center gap-1.5 text-[11px] text-white/30 font-mono">
          <Activity className="size-3" />
          <span>{block.key}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-white/30 font-mono">
          {block.bpm} BPM
        </div>
        <div className={`flex items-center gap-1.5 text-[11px] font-bold ${meta.text} font-mono uppercase`}>
          <span className={`size-1.5 rounded-full ${meta.bar}`} />
          {block.dynamic}
        </div>
      </motion.div>

      {/* Main */}
      <main
        className="flex-1 flex flex-col justify-center items-center px-8 md:px-16 lg:px-28 overflow-y-auto py-6"
        onClick={goNext}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={block.id + "-content"}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="w-full max-w-3xl"
          >
            {block.chords && showChords && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center mb-5"
              >
                <span className="inline-block text-sm md:text-base font-mono text-brand-cyan/60 tracking-widest px-4 py-1.5 rounded-full bg-brand-cyan/5 border border-brand-cyan/15">
                  {block.chords}
                </span>
              </motion.div>
            )}

            {block.lyrics && block.lyrics.filter(Boolean).length > 0 ? (
              <div className="space-y-4 md:space-y-5 text-center">
                {block.lyrics.filter(Boolean).map((line, i) => (
                  <motion.p
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.25 }}
                    className={`leading-relaxed ${
                      line.startsWith("[")
                        ? "text-base md:text-lg text-white/30 italic"
                        : "text-3xl sm:text-4xl md:text-5xl font-medium tracking-wide"
                    }`}
                  >
                    {line}
                  </motion.p>
                ))}
              </div>
            ) : (
              <div className="text-center">
                <p className="text-white/15 text-3xl md:text-4xl italic">[ {block.label || block.type} ]</p>
                {block.note && <p className="mt-8 text-white/30 text-lg">{block.note}</p>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Next preview */}
      {nextBlock && (
        <motion.div
          animate={{ opacity: showControls ? 1 : 0.2 }}
          className="flex justify-center pb-2"
        >
          <div className="flex items-center gap-2 text-[11px] text-white/25">
            <span>A seguir:</span>
            <span className={`font-bold ${dynamicMeta[nextBlock.dynamic as ValidDynamic].text}`}>
              {nextBlock.label || nextBlock.type}
            </span>
          </div>
        </motion.div>
      )}

      {/* Bottom nav */}
      <motion.div
        animate={{ opacity: showControls ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={showControls ? "" : "pointer-events-none"}
      >
        <div className="flex gap-1.5 justify-center px-6 pb-3 flex-wrap">
          {blocks.map((b, i) => {
            const m = dynamicMeta[b.dynamic];
            const isCurr = i === currentIdx;
            return (
              <button
                key={b.id}
                onClick={e => { e.stopPropagation(); setCurrentIdx(i); }}
                className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                  isCurr
                    ? `${meta.bar} text-white ring-2 ring-white/30 scale-105`
                    : `bg-white/5 ${m.text} hover:bg-white/10 opacity-60 hover:opacity-100`
                }`}
              >
                {b.label || b.type}
              </button>
            );
          })}
        </div>

        <footer className="border-t border-white/6 px-6 md:px-10 py-4 flex items-center justify-between bg-black/20">
          <button
            onClick={e => { e.stopPropagation(); goPrev(); }}
            disabled={currentIdx === 0}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/12 text-sm hover:bg-white/10 disabled:opacity-20 transition"
          >
            <ChevronLeft className="size-4" /> Anterior
          </button>

          <div className="text-center">
            <div className="text-white/25 text-sm font-mono">
              {currentIdx + 1} <span className="text-white/15">/</span> {blocks.length}
            </div>
            <div className="text-white/15 text-[9px] mt-1 hidden sm:flex items-center justify-center gap-1">
              <span className="px-1.5 py-0.5 rounded bg-white/5 font-mono">← →</span> navegar ·
              <span className="px-1.5 py-0.5 rounded bg-white/5 font-mono">C</span> cifra ·
              clique avança
            </div>
          </div>

          <button
            onClick={e => { e.stopPropagation(); goNext(); }}
            disabled={currentIdx === blocks.length - 1}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/12 text-sm hover:bg-white/10 disabled:opacity-20 transition"
          >
            Próximo <ChevronRight className="size-4" />
          </button>
        </footer>

        {/* Branding */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[9px] text-white/10 font-mono tracking-widest">
          SETMAP BAND · modo visualização
        </div>
      </motion.div>
    </div>
  );
}
