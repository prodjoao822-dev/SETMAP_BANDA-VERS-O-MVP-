import { createFileRoute, useParams, useNavigate } from "@tanstack/react-router";
import { getSongById, getSongs } from "@/lib/storage";
import { getSetlistById } from "@/lib/db";
import { dynamicMeta, type ArrangementBlock } from "@/lib/mock-data";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, ChevronRight, X, Minimize2,
  Music2, Activity, Eye, EyeOff, Maximize2, Users,
  Guitar, Piano, Drum, Music, Mic2, Clapperboard,
} from "lucide-react";

export const Route = createFileRoute("/stage/$songId")({
  validateSearch: (search: Record<string, unknown>): { sl?: string; si?: number } => ({
    sl: typeof search.sl === "string" ? search.sl : undefined,
    si: typeof search.si === "number" ? search.si : undefined,
  }),
  head: () => ({ meta: [{ title: "Modo Palco — Setmap Band" }] }),
  component: StagePage,
});

type Profile = "vocal" | "guitarra" | "teclado" | "bateria" | "baixo" | "director";

const PROFILES: Array<{ key: Profile; label: string; short: string; icon: React.ElementType; noteKey?: string }> = [
  { key: "vocal",    label: "Vocal",     short: "VOC", icon: Mic2,       noteKey: "vocal"    },
  { key: "guitarra", label: "Guitarra",  short: "GTR", icon: Guitar,     noteKey: "guitarra" },
  { key: "teclado",  label: "Teclado",   short: "KEYS",icon: Piano,      noteKey: "teclado"  },
  { key: "bateria",  label: "Bateria",   short: "DRM", icon: Drum,       noteKey: "bateria"  },
  { key: "baixo",    label: "Baixo",     short: "BASS",icon: Music,      noteKey: "baixo"    },
  { key: "director", label: "Diretor",   short: "DIR", icon: Clapperboard },
];

const PROFILE_KEY = "setmap:stageProfile";

function getProfileNote(block: ArrangementBlock, profile: Profile): string | null {
  if (profile === "director") return block.note ?? null;
  const p = PROFILES.find(p => p.key === profile);
  if (!p?.noteKey) return null;
  return block.instrumentNotes?.[p.noteKey] ?? block.note ?? null;
}

function StagePage() {
  const { songId } = useParams({ from: "/stage/$songId" });
  const { sl, si } = Route.useSearch();
  const navigate = useNavigate();
  const [blocks, setBlocks] = useState<ArrangementBlock[]>([]);
  const [songTitle, setSongTitle] = useState("");
  const [songArtist, setSongArtist] = useState("");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [focusMode, setFocusMode] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showChords, setShowChords] = useState(true);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [profile, setProfile] = useState<Profile>(() => {
    try { return (localStorage.getItem(PROFILE_KEY) as Profile) ?? "vocal"; } catch { return "vocal"; }
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Setlist context
  const currentSi = si ?? 0;
  const setlist = sl ? getSetlistById(sl) : null;
  const allSongs = getSongs();
  const setlistSongs = setlist
    ? setlist.songIds.flatMap(id => { const s = allSongs.find(x => x.id === id); return s ? [s] : []; })
    : [];
  const nextSetlistSong = sl && currentSi < setlistSongs.length - 1
    ? setlistSongs[currentSi + 1] ?? null
    : null;

  useEffect(() => {
    const s = getSongById(songId) ?? getSongs()[0];
    if (s) {
      setBlocks(s.blocks);
      setSongTitle(s.title);
      setSongArtist(s.artist);
    }
    function handleSync(e: Event) {
      const { songId: updatedId, blocks: updatedBlocks } = (e as CustomEvent).detail;
      if (updatedId === songId) setBlocks(updatedBlocks);
    }
    window.addEventListener("setmap:sync", handleSync);
    return () => window.removeEventListener("setmap:sync", handleSync);
  }, [songId]);

  // Persist profile
  useEffect(() => {
    try { localStorage.setItem(PROFILE_KEY, profile); } catch { /* ignore */ }
  }, [profile]);

  // Fullscreen sync
  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const goNext = useCallback(() => {
    setCurrentIdx(i => {
      const next = Math.min(i + 1, blocks.length - 1);
      if (next !== i) { setPrevIdx(i); if (contentRef.current) contentRef.current.scrollTop = 0; }
      return next;
    });
  }, [blocks.length]);

  const goPrev = useCallback(() => {
    setCurrentIdx(i => {
      const next = Math.max(i - 1, 0);
      if (next !== i) { setPrevIdx(i); if (contentRef.current) contentRef.current.scrollTop = 0; }
      return next;
    });
  }, []);

  const exitStage = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (sl) navigate({ to: "/setlists/$id", params: { id: sl } });
    else navigate({ to: "/editor/$songId", params: { songId } });
  }, [navigate, songId, sl]);

  // Keyboard controls
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); goNext(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
      else if (e.key === "Escape") {
        if (profileOpen) { setProfileOpen(false); return; }
        exitStage();
      }
      else if (e.key === "f" || e.key === "F") setFocusMode(f => !f);
      else if (e.key === "c" || e.key === "C") setShowChords(c => !c);
      else if (e.key === "p" || e.key === "P") setProfileOpen(p => !p);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev, exitStage, profileOpen]);

  // Auto-hide controls
  useEffect(() => {
    if (focusMode) return;
    let timer: ReturnType<typeof setTimeout>;
    function resetTimer() {
      setShowControls(true);
      clearTimeout(timer);
      timer = setTimeout(() => setShowControls(false), 4000);
    }
    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("click", resetTimer);
    resetTimer();
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("click", resetTimer);
    };
  }, [focusMode]);

  // Touch swipe
  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }
  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  if (blocks.length === 0) {
    return (
      <div className="fixed inset-0 bg-[#050508] text-white flex items-center justify-center">
        <div className="text-center">
          <Music2 className="size-12 text-white/10 mx-auto mb-4" />
          <p className="text-white/50 mb-4">Nenhum bloco no arranjo.</p>
          <button onClick={exitStage} className="px-4 py-2 rounded-lg border border-white/20 text-sm hover:bg-white/10 transition">
            Voltar ao editor
          </button>
        </div>
      </div>
    );
  }

  const block = blocks[currentIdx];
  const meta = dynamicMeta[block.dynamic];
  const nextBlock = blocks[currentIdx + 1];
  const progress = ((currentIdx + 1) / blocks.length) * 100;
  const profileMeta = PROFILES.find(p => p.key === profile)!;
  const profileNote = getProfileNote(block, profile);

  // What to show based on profile
  const showLyricsLarge = profile !== "bateria";
  const lyricsSize = profile === "vocal"
    ? "text-3xl sm:text-4xl md:text-5xl"
    : profile === "director"
    ? "text-2xl sm:text-3xl md:text-4xl"
    : "text-2xl sm:text-3xl md:text-4xl";

  return (
    <div
      className="fixed inset-0 bg-[#050508] text-white flex flex-col z-50 select-none overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Dynamic color stripe — left edge */}
      <motion.div
        key={block.dynamic}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.9 }}
        className={`fixed left-0 top-0 bottom-0 w-1 ${meta.bar}`}
      />

      {/* Progress bar */}
      <div className="fixed top-0 left-1 right-0 h-0.5 bg-white/5">
        <motion.div
          className={`h-full ${meta.bar}`}
          animate={{ width: `${progress}%` }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
      </div>

      {/* Header */}
      <motion.div
        animate={{ opacity: showControls && !focusMode ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={showControls && !focusMode ? "" : "pointer-events-none"}
      >
        <header className="h-14 flex items-center justify-between px-4 md:px-8 border-b border-white/6 bg-black/30 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={exitStage}
              className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm transition shrink-0"
            >
              <X className="size-4" /> {sl ? "Setlist" : "Sair"}
            </button>
            <span className="text-white/15">|</span>
            <div className="min-w-0">
              <span className="font-bold text-sm truncate block max-w-40 sm:max-w-none">{songTitle}</span>
              {songArtist && <span className="text-white/30 text-xs hidden sm:block">— {songArtist}</span>}
            </div>
            {setlist && (
              <span className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono text-white/25 px-2 py-0.5 rounded-full bg-white/5 border border-white/8 shrink-0">
                <Music2 className="size-2.5" />
                {setlist.name} · {currentSi + 1}/{setlistSongs.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-[10px] text-white/30 hidden sm:block">{block.key} · {block.bpm} BPM</span>

            {/* Profile selector button */}
            <button
              onClick={() => setProfileOpen(p => !p)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold transition border ${
                profileOpen
                  ? "bg-white/15 border-white/20 text-white"
                  : "bg-white/5 border-white/10 text-white/50 hover:text-white hover:bg-white/10"
              }`}
              title="Selecionar perfil (P)"
            >
              <profileMeta.icon className="size-3" />
              <span className="hidden sm:inline">{profileMeta.short}</span>
            </button>

            <button
              onClick={() => setShowChords(c => !c)}
              className="flex items-center gap-1 text-[10px] text-white/40 hover:text-white/70 transition"
              title="Mostrar/ocultar cifra (C)"
            >
              {showChords ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
            </button>
            <button
              onClick={toggleFullscreen}
              className="text-white/40 hover:text-white/70 transition"
              title="Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            </button>
            <button
              onClick={() => setFocusMode(f => !f)}
              className="text-white/40 hover:text-white/70 transition"
              title="Modo foco (F)"
            >
              <Minimize2 className="size-3.5" />
            </button>
          </div>
        </header>
      </motion.div>

      {/* Profile selector overlay */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed top-14 right-4 z-[60] bg-black/90 border border-white/15 rounded-xl p-2 shadow-2xl backdrop-blur-sm"
            onClick={e => e.stopPropagation()}
          >
            <p className="text-[9px] font-mono uppercase tracking-widest text-white/30 px-2 pb-2">Perfil do músico</p>
            {PROFILES.map(p => (
              <button
                key={p.key}
                onClick={() => { setProfile(p.key); setProfileOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition ${
                  profile === p.key
                    ? "bg-white/15 text-white font-semibold"
                    : "text-white/60 hover:text-white hover:bg-white/8"
                }`}
              >
                <p.icon className="size-3.5 shrink-0" />
                {p.label}
                {profile === p.key && <span className="ml-auto size-1.5 rounded-full bg-brand-cyan" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      {profileOpen && (
        <div className="fixed inset-0 z-[59]" onClick={() => setProfileOpen(false)} />
      )}

      {/* Block type badge */}
      <AnimatePresence mode="wait">
        <motion.div
          key={block.id + "-badge"}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.2 }}
          className={`flex justify-center pt-5 pb-0 ${focusMode ? "pt-14" : ""}`}
        >
          <div className={`inline-flex items-center gap-2.5 px-5 py-2 rounded-full text-xs font-bold tracking-widest uppercase ${meta.bg} ${meta.text} border border-white/10`}>
            <span className={`size-1.5 rounded-full ${meta.bar} animate-pulse`} />
            {block.label || block.type}
            <span className="text-white/20">·</span>
            <span className="font-mono">{block.bars} comp.</span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Metadata strip */}
      {!focusMode && (
        <motion.div
          animate={{ opacity: showControls ? 1 : 0.3 }}
          className="flex justify-center gap-6 pt-3 pb-1"
        >
          <div className="flex items-center gap-1.5 text-[11px] text-white/30 font-mono">
            <Activity className="size-3" />
            <span>{block.key}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-white/30 font-mono">
            <span>{block.bpm} BPM</span>
          </div>
          <div className={`flex items-center gap-1.5 text-[11px] font-bold ${meta.text} font-mono uppercase`}>
            <span className={`size-1.5 rounded-full ${meta.bar}`} />
            {block.dynamic}
          </div>
          {block.click && (
            <div className="flex items-center gap-1 text-[11px] text-white/20 font-mono">
              <span className="size-1.5 rounded-full bg-brand-cyan/60" />
              click
            </div>
          )}
          {/* Profile indicator */}
          <div className="flex items-center gap-1 text-[11px] font-mono text-white/20">
            <profileMeta.icon className="size-3" />
            {profileMeta.short}
          </div>
        </motion.div>
      )}

      {/* Main content */}
      <main
        ref={contentRef}
        className="flex-1 flex flex-col justify-center items-center px-6 md:px-14 lg:px-24 overflow-y-auto py-6"
        onClick={e => { if (e.target === e.currentTarget) goNext(); }}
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
            {/* Chords */}
            {block.chords && showChords && profile !== "bateria" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center mb-5"
              >
                <span className="inline-block text-sm md:text-base font-mono text-brand-cyan/60 tracking-widest px-4 py-1.5 rounded-full bg-brand-cyan/5 border border-brand-cyan/15">
                  {block.chords.replace(/\[[^\]]+\]/g, c => c.slice(1,-1)+" ").trim()}
                </span>
              </motion.div>
            )}

            {/* Director cues banner (director profile only, or when no lyrics) */}
            {block.cues && (profile === "director" || !(block.lyrics ?? []).filter(Boolean).length) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: profile === "director" ? 0.9 : 0.6 }}
                className="mb-6 px-4 py-3 rounded-xl border border-brand-royal/20 bg-brand-royal/8"
              >
                <p className="text-[10px] font-mono uppercase tracking-widest text-brand-royal/60 mb-1">Cues</p>
                <p className="text-sm text-white/70 leading-relaxed whitespace-pre-wrap font-mono">{block.cues}</p>
              </motion.div>
            )}

            {/* Lyrics / Content */}
            {showLyricsLarge && block.lyrics && block.lyrics.filter(Boolean).length > 0 ? (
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
                        : `${lyricsSize} font-medium tracking-wide`
                    }`}
                  >
                    {line}
                  </motion.p>
                ))}
              </div>
            ) : profile === "bateria" ? (
              /* Drummer view: focus on dynamic + notes */
              <div className="text-center space-y-6">
                <div className={`text-6xl md:text-8xl font-black uppercase ${meta.text}`}>
                  {block.dynamic.toUpperCase()}
                </div>
                <p className="text-white/30 text-xl italic">[ {block.label || block.type} ]</p>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-white/15 text-3xl md:text-4xl italic">[ {block.label || block.type} ]</p>
                {block.note && (
                  <p className="mt-8 text-white/35 text-lg md:text-xl font-light">{block.note}</p>
                )}
              </div>
            )}

            {/* Profile-specific note (prominent box) */}
            {profileNote && (
              <motion.div
                animate={{ opacity: focusMode ? 0 : profile === "vocal" ? 0.5 : 0.85 }}
                className={`mt-8 px-4 py-3 rounded-xl border ${
                  profile === "director"
                    ? "border-white/10 bg-white/5"
                    : "border-brand-cyan/15 bg-brand-cyan/5"
                }`}
              >
                <p className={`text-xs font-mono uppercase tracking-widest mb-1 ${
                  profile === "director" ? "text-white/30" : "text-brand-cyan/50"
                }`}>
                  {profileMeta.label}
                </p>
                <p className={`text-sm leading-relaxed ${
                  profile === "director" ? "text-white/60" : "text-white/80"
                }`}>
                  {profileNote}
                </p>
              </motion.div>
            )}

            {/* All instrument notes (director only) */}
            {profile === "director" && !focusMode && block.instrumentNotes && Object.values(block.instrumentNotes).some(Boolean) && (
              <motion.div
                animate={{ opacity: showControls ? 0.7 : 0.3 }}
                className="mt-6 flex flex-wrap justify-center gap-2"
              >
                {Object.entries(block.instrumentNotes).map(([key, note]) =>
                  note ? (
                    <span key={key} className="text-[11px] font-mono text-white/40 px-2.5 py-1 rounded-full bg-white/5 border border-white/8">
                      <span className="text-white/25 uppercase">{key}:</span> {note}
                    </span>
                  ) : null
                )}
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Next block preview */}
      <AnimatePresence>
        {nextBlock && !focusMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex justify-center pb-2"
          >
            <div className="flex items-center gap-2 text-[11px] text-white/25">
              <span>A seguir:</span>
              <span className={`font-bold ${dynamicMeta[nextBlock.dynamic].text}`}>
                {nextBlock.label || nextBlock.type}
              </span>
              {nextBlock.lyrics?.find(l => l && !l.startsWith("[")) && (
                <span className="hidden sm:block italic truncate max-w-48 text-white/15">
                  — {nextBlock.lyrics.find(l => l && !l.startsWith("["))}
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Próxima música (setlist mode, last block) */}
      <AnimatePresence>
        {nextSetlistSong && currentIdx === blocks.length - 1 && !focusMode && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="flex justify-center pb-2"
          >
            <button
              onClick={() => navigate({
                to: "/stage/$songId",
                params: { songId: nextSetlistSong!.id },
                search: { sl, si: currentSi + 1 },
              })}
              className="flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-white/10 border border-white/15 text-sm font-semibold hover:bg-white/15 hover:border-white/25 transition"
            >
              <ChevronRight className="size-4 text-brand-cyan" />
              Próxima: <span className="text-brand-cyan">{nextSetlistSong!.title}</span>
              <span className="text-white/30 text-xs ml-1">— {nextSetlistSong!.artist}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom: timeline + navigation */}
      <motion.div
        animate={{ opacity: showControls && !focusMode ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={showControls && !focusMode ? "" : "pointer-events-none"}
      >
        {/* Block pills */}
        <div className="flex gap-1.5 justify-center px-6 pb-3 flex-wrap">
          {blocks.map((b, i) => {
            const m = dynamicMeta[b.dynamic];
            const isCurr = i === currentIdx;
            const isPast = i < currentIdx;
            return (
              <button
                key={b.id}
                onClick={() => { setPrevIdx(currentIdx); setCurrentIdx(i); }}
                className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                  isCurr
                    ? `${meta.bar} text-white ring-2 ring-white/30 scale-105`
                    : isPast
                    ? `bg-white/5 ${m.text} opacity-40 hover:opacity-70`
                    : `bg-white/5 ${m.text} hover:bg-white/10`
                }`}
              >
                {b.label || b.type}
              </button>
            );
          })}
        </div>

        {/* Navigation footer */}
        <footer className="border-t border-white/6 px-4 md:px-8 py-4 flex items-center justify-between bg-black/20">
          <button
            onClick={goPrev}
            disabled={currentIdx === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/12 text-sm hover:bg-white/10 disabled:opacity-20 transition"
          >
            <ChevronLeft className="size-4" /> <span className="hidden sm:inline">Anterior</span>
          </button>

          <div className="text-center">
            <div className="text-white/25 text-sm font-mono">
              {currentIdx + 1} <span className="text-white/15">/</span> {blocks.length}
            </div>
            <div className="text-white/15 text-[10px] mt-1 hidden sm:block">
              ← → navegar · F foco · C cifra · P perfil · Esc sair
            </div>
            <div className="text-white/15 text-[10px] mt-1 sm:hidden">
              ← swipe →
            </div>
          </div>

          <button
            onClick={goNext}
            disabled={currentIdx === blocks.length - 1}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/12 text-sm hover:bg-white/10 disabled:opacity-20 transition"
          >
            <span className="hidden sm:inline">Próximo</span> <ChevronRight className="size-4" />
          </button>
        </footer>
      </motion.div>

      {/* Focus mode exit hint */}
      {focusMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-6 right-6 text-white/15 text-xs cursor-pointer hover:text-white/35 transition"
          onClick={() => setFocusMode(false)}
        >
          Pressione F ou clique para sair do foco
        </motion.div>
      )}
    </div>
  );
}
