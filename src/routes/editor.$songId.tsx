import { createFileRoute, Link, useParams, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { dynamicMeta, type ArrangementBlock, type Dynamic } from "@/lib/mock-data";
import {
  getSongById, getSongs, updateBlocks, updateSong, createSnapshot, addActivity,
} from "@/lib/db";
import type { Song } from "@/lib/mock-data";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useRef, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, useSortable, horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Maximize2, Music, Headphones, Mic2, Drum, Plus, GripVertical,
  Camera, Save, Check, Loader2, X, Trash2, AlignLeft, Upload,
  Share2, Copy, ChevronDown, Zap, Volume2, Shuffle, TrendingUp,
  ChevronsUp, ChevronsDown, ExternalLink, Link2, FileText, Files,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/editor/$songId")({
  head: () => ({ meta: [{ title: "Editor — Setmap Band" }] }),
  component: EditorPage,
});

const BLOCK_DEFAULTS: Record<ArrangementBlock["type"], { bars: number; dynamic: Dynamic }> = {
  INTRO:        { bars: 8,  dynamic: "quiet"  },
  VERSE:        { bars: 16, dynamic: "soft"   },
  PRE:          { bars: 8,  dynamic: "mid"    },
  CHORUS:       { bars: 16, dynamic: "peak"   },
  BRIDGE:       { bars: 24, dynamic: "strong" },
  MINISTRAÇÃO:  { bars: 32, dynamic: "mid"    },
  INSTRUMENTAL: { bars: 16, dynamic: "mid"    },
  OUTRO:        { bars: 8,  dynamic: "quiet"  },
};

const BLOCK_PICKER_META: Array<{
  type: ArrangementBlock["type"];
  label: string;
  desc: string;
  icon: React.ElementType;
}> = [
  { type: "INTRO",        label: "Intro",          desc: "Abertura da música",              icon: Music },
  { type: "VERSE",        label: "Verso",           desc: "Estrofe, letra principal",        icon: AlignLeft },
  { type: "PRE",          label: "Pré-Refrão",      desc: "Construção antes do clímax",      icon: TrendingUp },
  { type: "CHORUS",       label: "Refrão",          desc: "Clímax e maior energia",          icon: Zap },
  { type: "BRIDGE",       label: "Ponte",           desc: "Contraste melódico ou letra",     icon: Shuffle },
  { type: "MINISTRAÇÃO",  label: "Ministração",     desc: "Fluxo livre e espontâneo",        icon: Mic2 },
  { type: "INSTRUMENTAL", label: "Instrumental",    desc: "Solo ou passagem sem letra",      icon: Headphones },
  { type: "OUTRO",        label: "Outro / Final",   desc: "Fechamento e resolução",          icon: Volume2 },
];

const INSTR_TABS = [
  { key: "geral",    label: "Geral",    placeholder: "Observações gerais, direções de cena, técnico de som…" },
  { key: "guitarra", label: "GTR",      placeholder: "Riff, drive, delay, ambiência, entrada, pedais…" },
  { key: "teclado",  label: "Keys",     placeholder: "Pad, piano, synth, automação, preset…" },
  { key: "bateria",  label: "Drums",    placeholder: "Groove, virada, dinâmica, vassourinha, rim…" },
  { key: "baixo",    label: "Bass",     placeholder: "Marcação, subida, walking, dinâmica…" },
  { key: "vocal",    label: "Vocal",    placeholder: "Divisão vocal, backing, cues, harmonia…" },
];

interface ParsedSection {
  type: ArrangementBlock["type"];
  label: string;
  lines: string[];
}

const SECTION_MAP: Array<[string, ArrangementBlock["type"]]> = [
  ["ministração", "MINISTRAÇÃO"],
  ["ministracao", "MINISTRAÇÃO"],
  ["instrumental", "INSTRUMENTAL"],
  ["bridge", "BRIDGE"],
  ["ponte", "BRIDGE"],
  ["pré-refrão", "PRE"],
  ["pre-refrao", "PRE"],
  ["pré refrão", "PRE"],
  ["pre refrao", "PRE"],
  ["pré", "PRE"],
  ["pre", "PRE"],
  ["intro", "INTRO"],
  ["introdução", "INTRO"],
  ["introducao", "INTRO"],
  ["outro", "OUTRO"],
  ["final", "OUTRO"],
  ["coro", "CHORUS"],
  ["chorus", "CHORUS"],
  ["refrão", "CHORUS"],
  ["refrao", "CHORUS"],
  ["verso", "VERSE"],
  ["verse", "VERSE"],
];

function parseLyricsText(text: string): ParsedSection[] {
  const sections: ParsedSection[] = [];
  let current: ParsedSection | null = null;

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trimEnd();
    const match = line.match(/^\[(.+?)\]$/);
    if (match) {
      if (current && current.lines.some(l => l.trim())) sections.push(current);
      const raw = match[1].trim();
      const lower = raw.toLowerCase();
      let blockType: ArrangementBlock["type"] = "VERSE";
      for (const [key, type] of SECTION_MAP) {
        if (lower.startsWith(key)) { blockType = type; break; }
      }
      current = { type: blockType, label: raw, lines: [] };
    } else if (current) {
      current.lines.push(line);
    } else if (line.trim()) {
      current = { type: "VERSE", label: "Verso", lines: [line] };
    }
  }
  if (current && current.lines.some(l => l.trim())) sections.push(current);

  return sections.map(s => {
    const first = s.lines.findIndex(l => l.trim());
    const last = [...s.lines].reverse().findIndex(l => l.trim());
    return {
      ...s,
      lines: s.lines.slice(first === -1 ? 0 : first, last === -1 ? s.lines.length : s.lines.length - last),
    };
  }).filter(s => s.lines.some(l => l.trim()));
}

// ─── Transpose utilities ──────────────────────────────────────────────────────
const CHROMATIC_SHARP = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const CHROMATIC_FLAT  = ["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"];

function transposeRoot(note: string, st: number): string {
  const si = CHROMATIC_SHARP.indexOf(note);
  const fi = CHROMATIC_FLAT.indexOf(note);
  const idx = si !== -1 ? si : fi;
  if (idx === -1) return note;
  const newIdx = ((idx + st) % 12 + 12) % 12;
  return si !== -1 ? CHROMATIC_SHARP[newIdx] : CHROMATIC_FLAT[newIdx];
}

function transposeChordStr(chord: string, st: number): string {
  const m = chord.match(/^([A-G][b#]?)(.*)/);
  if (!m) return chord;
  return transposeRoot(m[1], st) + m[2];
}

function transposeChordsText(text: string, st: number): string {
  if (!text || st === 0) return text;
  if (text.includes("[")) {
    return text.replace(/\[([^\]]+)\]/g, (_, ch) => `[${transposeChordStr(ch, st)}]`);
  }
  return text.split(/(\s+)/).map(t => /^\s+$/.test(t) ? t : transposeChordStr(t, st)).join("");
}

function transposeKey(key: string, st: number): string {
  const m = key.match(/^([A-G][b#]?)(.*)/);
  if (!m) return key;
  return transposeRoot(m[1], st) + m[2];
}

// ─── ChordPro renderer ────────────────────────────────────────────────────────
interface ChordToken { chord?: string; text: string; }

function parseChordPro(line: string): ChordToken[] {
  const tokens: ChordToken[] = [];
  let lastIdx = 0;
  const regex = /\[([^\]]+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) tokens.push({ text: line.slice(lastIdx, match.index) });
    const afterChord = line.slice(match.index + match[0].length);
    const nextIdx = afterChord.search(/\[/);
    const syllable = nextIdx === -1 ? afterChord : afterChord.slice(0, nextIdx);
    tokens.push({ chord: match[1], text: syllable });
    lastIdx = match.index + match[0].length + syllable.length;
  }
  if (lastIdx < line.length) tokens.push({ text: line.slice(lastIdx) });
  return tokens;
}

function ChordProDisplay({ text }: { text: string }) {
  if (!text.includes("[")) {
    return <span className="font-mono text-brand-cyan/70 tracking-widest">{text}</span>;
  }
  const tokens = parseChordPro(text);
  return (
    <span className="inline-flex flex-wrap items-end gap-0">
      {tokens.map((t, i) => (
        <span key={i} className="inline-flex flex-col items-start">
          {t.chord && (
            <span className="text-brand-cyan text-[11px] font-mono leading-none mb-0.5 whitespace-pre">
              {t.chord}
            </span>
          )}
          <span className="whitespace-pre">{t.text || (t.chord ? "  " : "")}</span>
        </span>
      ))}
    </span>
  );
}

function uid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function encodeShareUrl(song: Song, blocks: ArrangementBlock[]): string {
  const compact = {
    v: 1, t: song.title, a: song.artist, k: song.key, b: song.bpm,
    bl: blocks.map(b => ({
      ty: b.type, l: b.label,
      ly: (b.lyrics ?? []).filter(Boolean),
      cues: b.cues || undefined,
      ch: b.chords || undefined,
      n: b.note || undefined,
      bpm: b.bpm, k: b.key, bar: b.bars, dyn: b.dynamic,
      in: b.instrumentNotes || undefined,
    })),
  };
  try {
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
    return `${window.location.origin}/view/${encoded}`;
  } catch {
    return "";
  }
}

function EditorPage() {
  const { songId } = useParams({ from: "/editor/$songId" });
  const { user } = useAuth();
  const navigate = useNavigate();

  const [song, setSong]               = useState<Song | null>(null);
  const [blocks, setBlocks]           = useState<ArrangementBlock[]>([]);
  const [activeId, setActiveId]       = useState<string>("");
  const [saveStatus, setSaveStatus]   = useState<"idle" | "saving" | "saved">("idle");
  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const [snapshotLabel, setSnapshotLabel] = useState("");
  const [snapshotError, setSnapshotError] = useState("");

  // Import lyrics state
  const [importOpen, setImportOpen]   = useState(false);
  const [importText, setImportText]   = useState("");

  // Share state
  const [shareOpen, setShareOpen]     = useState(false);
  const [shareUrl, setShareUrl]       = useState("");

  // Delete confirm (inspector)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Block picker
  const [pickerOpen, setPickerOpen]   = useState(false);

  // Instrument tab
  const [instrTab, setInstrTab]       = useState("geral");

  // Lyrics / Cues tab
  const [blockTab, setBlockTab]       = useState<"letra" | "cues">("letra");

  // Reference URL
  const [refUrlOpen, setRefUrlOpen]   = useState(false);
  const [refUrlInput, setRefUrlInput] = useState("");

  // Lyrics editor state
  const [lyricsText, setLyricsText]   = useState("");
  const lyricsTimer   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef   = useRef(activeId);
  activeIdRef.current = activeId;
  const textareaRef   = useRef<HTMLTextAreaElement>(null);
  const saveTimer     = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Load song ───────────────────────────────────────────────────────────
  useEffect(() => {
    const s = getSongById(songId) ?? getSongs()[0] ?? null;
    if (s) {
      setSong(s);
      const bl = s.blocks.length ? s.blocks : [];
      setBlocks(bl);
      const defaultActive = bl[3]?.id ?? bl[0]?.id ?? "";
      setActiveId(defaultActive);
    }
  }, [songId]);

  useEffect(() => {
    const b = blocks.find(b => b.id === activeId);
    setLyricsText((b?.lyrics ?? []).join("\n"));
    requestAnimationFrame(() => autoResize());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  useEffect(() => {
    function handleSync(e: Event) {
      const { songId: id, blocks: bl } = (e as CustomEvent).detail;
      if (id === songId) setBlocks(bl);
    }
    window.addEventListener("setmap:sync", handleSync);
    return () => window.removeEventListener("setmap:sync", handleSync);
  }, [songId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setPickerOpen(false);
      if ((e.key === "n" || e.key === "N") && !e.ctrlKey && !e.metaKey) {
        const tag = (e.target as HTMLElement).tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") setPickerOpen(p => !p);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Reset instrument tab and block tab when block changes
  useEffect(() => { setInstrTab("geral"); setBlockTab("letra"); }, [activeId]);
  // Reset delete confirm when block changes
  useEffect(() => { setConfirmDeleteId(null); }, [activeId]);

  // ─── Autosave ─────────────────────────────────────────────────────────────
  function scheduleAutosave(newBlocks: ArrangementBlock[]) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaveStatus("saving");
    saveTimer.current = setTimeout(() => {
      if (song) {
        updateBlocks(song.id, newBlocks);
        if (user) addActivity({ who: user.name, what: "editou o arranjo de", target: song.title });
      }
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
    }, 1200);
  }

  function applyBlocks(newBlocks: ArrangementBlock[]) {
    setBlocks(newBlocks);
    scheduleAutosave(newBlocks);
  }

  function updateActive(patch: Partial<ArrangementBlock>) {
    applyBlocks(blocks.map(b => b.id === activeId ? { ...b, ...patch } : b));
  }

  // ─── Lyrics editor ────────────────────────────────────────────────────────
  function autoResize() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }

  function handleLyricsChange(text: string) {
    const editingId = activeId;
    setLyricsText(text);
    autoResize();
    if (lyricsTimer.current) clearTimeout(lyricsTimer.current);
    lyricsTimer.current = setTimeout(() => {
      if (activeIdRef.current !== editingId) return;
      const lines = text ? text.split("\n") : [];
      setBlocks(prev => {
        const next = prev.map(b => b.id === editingId ? { ...b, lyrics: lines } : b);
        scheduleAutosave(next);
        return next;
      });
    }, 600);
  }

  // ─── Import lyrics ────────────────────────────────────────────────────────
  const importPreview = useMemo(() => parseLyricsText(importText), [importText]);

  function handleImportLyrics() {
    if (!importPreview.length) return;
    const usedIds = new Set<string>();
    const newBlocks: ArrangementBlock[] = importPreview.map(s => {
      const existing = blocks.find(b => b.type === s.type && !usedIds.has(b.id));
      if (existing) {
        usedIds.add(existing.id);
        return { ...existing, lyrics: s.lines, label: s.label };
      }
      const d = BLOCK_DEFAULTS[s.type];
      return {
        id: uid(), type: s.type, label: s.label,
        bars: d.bars, dynamic: d.dynamic,
        key: song?.key ?? "C",
        bpm: song?.bpm ?? 70,
        instruments: [], click: true, playback: false,
        lyrics: s.lines,
      };
    });
    applyBlocks(newBlocks);
    setActiveId(newBlocks[0]?.id ?? "");
    setImportOpen(false);
    setImportText("");
    toast.success(`${newBlocks.length} blocos importados com sucesso.`);
    if (song && user) addActivity({ who: user.name, what: "importou letra de", target: song.title });
  }

  // ─── Block CRUD ───────────────────────────────────────────────────────────
  function addBlock(type: ArrangementBlock["type"]) {
    const ref = blocks.find(b => b.id === activeId) ?? blocks[blocks.length - 1];
    const d = BLOCK_DEFAULTS[type];
    const nb: ArrangementBlock = {
      id: uid(), type, bars: d.bars, dynamic: d.dynamic,
      key: ref?.key ?? song?.key ?? "C",
      bpm: ref?.bpm ?? song?.bpm ?? 70,
      instruments: ref?.instruments ?? [],
      click: true, playback: false, lyrics: [],
    };
    const idx = blocks.findIndex(b => b.id === activeId);
    const next = idx >= 0
      ? [...blocks.slice(0, idx + 1), nb, ...blocks.slice(idx + 1)]
      : [...blocks, nb];
    applyBlocks(next);
    setActiveId(nb.id);
  }

  function deleteBlock(id: string) {
    const block = blocks.find(b => b.id === id);
    const next = blocks.filter(b => b.id !== id);
    applyBlocks(next);
    if (activeId === id) setActiveId(next[0]?.id ?? "");
    setConfirmDeleteId(null);
    toast.success(`Bloco "${block?.label || block?.type}" removido.`);
  }

  function duplicateBlock(id: string) {
    const b = blocks.find(bl => bl.id === id);
    if (!b) return;
    const nb: ArrangementBlock = { ...b, id: uid(), label: (b.label || b.type) + " (cópia)" };
    const idx = blocks.findIndex(bl => bl.id === id);
    const next = [...blocks.slice(0, idx + 1), nb, ...blocks.slice(idx + 1)];
    applyBlocks(next);
    setActiveId(nb.id);
    toast.success("Bloco duplicado.");
  }

  function transposeAllBlocks(st: number) {
    if (!song) return;
    const newBlocks = blocks.map(b => ({
      ...b,
      key: transposeKey(b.key, st),
      chords: b.chords ? transposeChordsText(b.chords, st) : b.chords,
    }));
    const newSongKey = transposeKey(song.key, st);
    updateSong(song.id, { key: newSongKey });
    setSong(prev => prev ? { ...prev, key: newSongKey } : prev);
    applyBlocks(newBlocks);
    toast.success(`Transposto ${st > 0 ? "+" : ""}${st} semitom${Math.abs(st) !== 1 ? "s" : ""} → ${newSongKey}`);
  }

  function handleManualSave() {
    if (!song) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    updateBlocks(song.id, blocks);
    setSaveStatus("saved");
    toast.success("Arranjo salvo.");
    setTimeout(() => setSaveStatus("idle"), 2500);
  }

  function handleSnapshot(e: React.FormEvent) {
    e.preventDefault();
    if (!song || !user) return;
    const label = snapshotLabel.trim();
    if (!label) { setSnapshotError("Informe um nome para o snapshot."); return; }
    createSnapshot(song.id, label, user.name);
    toast.success(`Snapshot "${label}" criado.`);
    setSnapshotOpen(false);
    setSnapshotLabel("");
    setSnapshotError("");
  }

  function handleShare() {
    if (!song) return;
    const url = encodeShareUrl(song, blocks);
    setShareUrl(url);
    setShareOpen(true);
  }

  // ─── Drag & drop ─────────────────────────────────────────────────────────
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  function onDragEnd(e: DragEndEvent) {
    const { active: a, over } = e;
    if (!over || a.id === over.id) return;
    const oi = blocks.findIndex(b => b.id === a.id);
    const ni = blocks.findIndex(b => b.id === over.id);
    applyBlocks(arrayMove(blocks, oi, ni));
  }

  const active = blocks.find(b => b.id === activeId) ?? blocks[0] ?? null;

  if (!song) {
    return (
      <AppShell title="Editor">
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center text-muted-foreground text-sm">
          <Loader2 className="size-5 animate-spin mr-2" /> Carregando arranjo…
        </div>
      </AppShell>
    );
  }

  // ─── JSX ──────────────────────────────────────────────────────────────────
  return (
    <AppShell title={`Editor • ${song.title}`}>
      <div className="flex flex-col h-[calc(100vh-4rem)]">

        {/* ── Top bar ── */}
        <div className="h-12 border-b border-border bg-surface-1/30 flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <Music className="size-3.5 text-brand-cyan" />
              <span className="font-semibold truncate">{song.title}</span>
              <span className="text-muted-foreground hidden sm:inline">•</span>
              <span className="text-muted-foreground truncate hidden sm:inline">{song.artist}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 ml-3">
              <Tag>{song.key}</Tag>
              <Tag>{song.bpm} BPM</Tag>
              <Tag>{blocks.length} blocos</Tag>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:flex items-center gap-1 text-[10px] text-muted-foreground min-w-[58px]">
              {saveStatus === "saving" && <><Loader2 className="size-3 animate-spin" /> Salvando</>}
              {saveStatus === "saved"  && <><Check  className="size-3 text-brand-cyan"  /> Salvo</>}
            </span>

            {/* Transpose controls */}
            <div className="hidden sm:flex items-center gap-0.5 border border-border rounded-md overflow-hidden">
              <button
                onClick={() => transposeAllBlocks(-1)}
                title="Transpor -1 semitom"
                className="px-2 py-1.5 text-[10px] font-mono hover:bg-surface-1 transition flex items-center gap-0.5 text-muted-foreground hover:text-foreground"
              >
                <ChevronsDown className="size-3" /> -1
              </button>
              <span className="text-[10px] font-mono text-brand-cyan/70 px-1.5 py-1.5 bg-surface-1 border-x border-border">
                {song.key}
              </span>
              <button
                onClick={() => transposeAllBlocks(1)}
                title="Transpor +1 semitom"
                className="px-2 py-1.5 text-[10px] font-mono hover:bg-surface-1 transition flex items-center gap-0.5 text-muted-foreground hover:text-foreground"
              >
                <ChevronsUp className="size-3" /> +1
              </button>
            </div>

            {/* Reference URL */}
            <button
              onClick={() => { setRefUrlInput(song.referenceUrl ?? ""); setRefUrlOpen(true); }}
              title={song.referenceUrl ? "Ver referência" : "Adicionar link de referência"}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border transition ${
                song.referenceUrl
                  ? "border-brand-cyan/40 text-brand-cyan/80 bg-brand-cyan/5 hover:bg-brand-cyan/10"
                  : "border-border hover:bg-surface-1 text-muted-foreground"
              }`}
            >
              <Link2 className="size-3" />
              <span className="hidden lg:inline">{song.referenceUrl ? "Ref." : "Ref."}</span>
            </button>

            <button
              onClick={handleManualSave}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-border hover:bg-surface-1 transition"
            >
              <Save className="size-3" /> Salvar
            </button>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-border hover:bg-surface-1 transition"
              title="Compartilhar arranjo"
            >
              <Share2 className="size-3" /> <span className="hidden sm:inline">Compartilhar</span>
            </button>
            <button
              onClick={() => setSnapshotOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-surface-2 hover:bg-surface-3 transition"
            >
              <Camera className="size-3" /> Snapshot
            </button>
            <Link
              to="/stage/$songId"
              params={{ songId: song.id }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-bold bg-gradient-brand text-white glow-brand"
            >
              <Maximize2 className="size-3" /> MODO PALCO
            </Link>
          </div>
        </div>

        {/* ── Workspace ── */}
        <div className="flex-1 grid grid-cols-12 min-h-0">

          {/* Left: palette */}
          <aside className="col-span-2 border-r border-border bg-sidebar/40 p-4 overflow-y-auto hidden lg:block">
            <SectionLabel>Adicionar bloco</SectionLabel>
            <button
              onClick={() => setPickerOpen(true)}
              className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-gradient-brand text-white text-xs font-bold glow-brand hover:translate-y-[-1px] transition-transform"
            >
              <Plus className="size-3.5" /> Novo bloco
            </button>
            <div className="mt-3 space-y-1">
              {BLOCK_PICKER_META.map(({ type: t, label, desc, icon: Icon }) => {
                const m = dynamicMeta[BLOCK_DEFAULTS[t].dynamic];
                return (
                  <button
                    key={t}
                    onClick={() => addBlock(t)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-surface-2 transition group"
                  >
                    <span className={`size-5 rounded grid place-items-center shrink-0 ${m.bg}`}>
                      <Icon className={`size-3 ${m.text}`} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold leading-none truncate">{label}</div>
                      <div className="text-[9px] text-muted-foreground mt-0.5 truncate">{desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            <SectionLabel className="mt-6">Dinâmica</SectionLabel>
            <div className="space-y-1 mt-2">
              {Object.entries(dynamicMeta).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2 text-xs px-2 py-1.5 rounded hover:bg-surface-1 transition">
                  <span className={`size-2.5 rounded ${v.bar}`} />
                  <span className="font-medium">{v.label}</span>
                </div>
              ))}
            </div>
            <SectionLabel className="mt-6">Instrumentação</SectionLabel>
            <div className="space-y-1.5 mt-2">
              {[{i:Mic2,n:"Voz Lead"},{i:Music,n:"Keys 1"},{i:Music,n:"Pad"},{i:Drum,n:"Drums"},{i:Music,n:"Bass"},{i:Music,n:"GTR 1"},{i:Music,n:"GTR 2"}].map(({i:I,n}) => (
                <div key={n} className="flex items-center justify-between text-xs px-2 py-1 rounded hover:bg-surface-1">
                  <div className="flex items-center gap-2"><I className="size-3 text-muted-foreground"/><span>{n}</span></div>
                  <span className="size-1.5 rounded-full bg-brand-cyan/60"/>
                </div>
              ))}
            </div>
          </aside>

          {/* Center: timeline + lyrics */}
          <main className="col-span-12 lg:col-span-7 flex flex-col min-w-0 overflow-hidden">

            {/* Timeline */}
            <div className="border-b border-border p-4 overflow-hidden shrink-0">
              <div className="flex items-center justify-between mb-3">
                <SectionLabel>Timeline musical</SectionLabel>
                <div className="text-[10px] font-mono text-muted-foreground">
                  {blocks.length} blocos · {blocks.reduce((a,b) => a + b.bars, 0)} compassos
                </div>
              </div>
              {blocks.length === 0 ? (
                <div
                  onClick={() => setPickerOpen(true)}
                  className="timeline-track rounded-lg ring-1 ring-white/5 p-6 flex items-center justify-center gap-2 text-muted-foreground text-xs cursor-pointer hover:border-brand-cyan/30 hover:text-brand-cyan transition group"
                >
                  <Plus className="size-4 group-hover:text-brand-cyan transition" />
                  Clique para adicionar o primeiro bloco
                </div>
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                  <SortableContext items={blocks.map(b => b.id)} strategy={horizontalListSortingStrategy}>
                    <div className="relative timeline-track rounded-lg ring-1 ring-white/5 p-2 flex gap-1.5 overflow-x-auto scrollbar-hide">
                      <AnimatePresence mode="popLayout" initial={false}>
                        {blocks.map(b => (
                          <SortableBlock
                            key={b.id} block={b}
                            isActive={b.id === activeId}
                            onSelect={() => setActiveId(b.id)}
                            onDelete={() => deleteBlock(b.id)}
                          />
                        ))}
                      </AnimatePresence>
                      <button
                        onClick={() => setPickerOpen(true)}
                        className="shrink-0 w-12 grid place-items-center rounded-md border-2 border-dashed border-white/10 hover:border-brand-cyan/50 hover:bg-brand-cyan/5 hover:text-brand-cyan text-muted-foreground transition"
                        title="Adicionar bloco"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>
                  </SortableContext>
                </DndContext>
              )}
              {/* Dynamic intensity bar */}
              {blocks.length > 0 && (
                <div className="flex gap-px mt-2 px-2 h-1 rounded-full overflow-hidden">
                  {blocks.map(b => {
                    const m = dynamicMeta[b.dynamic];
                    return <div key={b.id+"r"} style={{ flex: b.bars }} className={`${m.bar} opacity-60`} />;
                  })}
                </div>
              )}
            </div>

            {/* ── Lyrics section ── */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlignLeft className="size-3.5 text-muted-foreground" />
                  <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                    Letra por bloco · clique para editar
                  </span>
                </div>
                <button
                  onClick={() => setImportOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[10px] font-semibold bg-surface-1 border border-border hover:bg-surface-2 hover:border-brand-cyan/30 transition"
                >
                  <Upload className="size-3" /> Importar letra
                </button>
              </div>

              {blocks.length === 0 && (
                <div className="text-center text-muted-foreground text-sm py-10">
                  Adicione blocos na timeline para editar a letra.
                </div>
              )}

              {blocks.map(b => {
                const m = dynamicMeta[b.dynamic];
                const isSel = b.id === activeId;
                return (
                  <motion.div
                    key={b.id}
                    onClick={() => setActiveId(b.id)}
                    layout
                    className={`rounded-xl border p-4 transition-all ${
                      isSel
                        ? `${m.bg} border-brand-cyan/40 ring-1 ring-brand-cyan/30`
                        : "bg-surface-1/30 border-border hover:border-white/15 cursor-pointer"
                    }`}
                  >
                    {/* Block header */}
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`text-[10px] font-bold ${m.text} px-1.5 py-0.5 rounded ${m.bg}`}>
                        {b.label || b.type}
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {b.bars} compassos · {b.key} · {b.bpm} bpm
                      </span>
                      {isSel && (
                        <span className="ml-auto text-[10px] text-brand-cyan/60 font-mono">
                          {lyricsText.split("\n").filter(Boolean).length} linhas
                        </span>
                      )}
                    </div>

                    {/* Chords field */}
                    {isSel ? (
                      <input
                        value={b.chords ?? ""}
                        onChange={e => {
                          const val = e.target.value;
                          setBlocks(prev => {
                            const next = prev.map(bl => bl.id === b.id ? { ...bl, chords: val } : bl);
                            scheduleAutosave(next);
                            return next;
                          });
                        }}
                        onClick={e => e.stopPropagation()}
                        placeholder="Cifra: G  Em  Am  D  (ou [G]palavra [Em]palavra...)"
                        className="w-full bg-transparent focus:outline-none text-[11px] font-mono text-brand-cyan/80 placeholder:text-muted-foreground/25 mb-2 pb-1 border-b border-white/8 focus:border-brand-cyan/30 transition-colors"
                        spellCheck={false}
                      />
                    ) : (
                      b.chords && (
                        <div className="text-[11px] font-mono text-brand-cyan/60 mb-2 truncate">
                          <ChordProDisplay text={b.chords} />
                        </div>
                      )
                    )}

                    {/* Letra / Cues tab switcher (only when selected) */}
                    {isSel && (
                      <div className="flex gap-1 mb-3" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => setBlockTab("letra")}
                          className={`px-2.5 py-1 rounded text-[10px] font-semibold transition ${
                            blockTab === "letra"
                              ? "bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30"
                              : "bg-surface-1 text-muted-foreground hover:bg-surface-2 border border-transparent"
                          }`}
                        >
                          Letra (cantada)
                        </button>
                        <button
                          onClick={() => setBlockTab("cues")}
                          className={`px-2.5 py-1 rounded text-[10px] font-semibold transition flex items-center gap-1 ${
                            blockTab === "cues"
                              ? "bg-brand-royal/20 text-brand-royal border border-brand-royal/30"
                              : "bg-surface-1 text-muted-foreground hover:bg-surface-2 border border-transparent"
                          }`}
                        >
                          <FileText className="size-2.5" />
                          Cues / Instruções
                          {b.cues && <span className="size-1.5 rounded-full bg-brand-royal ml-0.5" />}
                        </button>
                      </div>
                    )}

                    {/* Lyrics editor / viewer */}
                    {!isSel || blockTab === "letra" ? (
                      isSel ? (
                        <textarea
                          ref={textareaRef}
                          value={lyricsText}
                          onChange={e => handleLyricsChange(e.target.value)}
                          onClick={e => e.stopPropagation()}
                          placeholder={"Digite a letra cantada linha por linha…\n\nEx:\nEspírito Deus, sobre as águas guie-me\nAonde minha fé esteja sem fronteiras\n\nNOTA: Esta aba é para a letra que aparece no Modo Palco."}
                          className="w-full bg-transparent resize-none focus:outline-none text-base leading-relaxed placeholder:text-muted-foreground/30 min-h-[120px] overflow-hidden"
                          style={{ height: "auto" }}
                          spellCheck={false}
                        />
                      ) : (
                        <div className="space-y-1.5">
                          {(b.lyrics ?? []).filter(Boolean).map((l, i) => (
                            <p key={i} className={`leading-relaxed ${
                              l.startsWith("[")
                                ? "italic text-muted-foreground text-sm"
                                : "text-base"
                            }`}>{l}</p>
                          ))}
                          {(!b.lyrics?.filter(Boolean).length) && (
                            <p className="text-sm text-muted-foreground/40 italic">
                              Clique para adicionar a letra deste bloco…
                            </p>
                          )}
                        </div>
                      )
                    ) : (
                      /* Cues editor */
                      <textarea
                        value={b.cues ?? ""}
                        onChange={e => {
                          const val = e.target.value;
                          setBlocks(prev => {
                            const next = prev.map(bl => bl.id === b.id ? { ...bl, cues: val } : bl);
                            scheduleAutosave(next);
                            return next;
                          });
                        }}
                        onClick={e => e.stopPropagation()}
                        placeholder={"Instruções técnicas, cues de cena, direções de ministração…\n\nEx:\nEntrar devagar. Esperar 2 compassos antes da banda.\nDiretor: puxar banda na virada.\n\nEsta aba NÃO aparece no modo palco vocal."}
                        rows={5}
                        className="w-full bg-transparent resize-none focus:outline-none text-sm leading-relaxed placeholder:text-muted-foreground/30 min-h-[100px] font-mono text-foreground/80"
                        spellCheck={false}
                      />
                    )}

                    {/* Notes */}
                    {b.note && (
                      <div className="mt-3 inline-flex items-start gap-2 px-2.5 py-1.5 bg-surface-2 rounded text-[11px] text-muted-foreground border-l-2 border-brand-cyan">
                        <Headphones className="size-3 mt-0.5 shrink-0" /> {b.note}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </main>

          {/* Right: inspector */}
          <aside className="col-span-3 border-l border-border bg-sidebar/40 overflow-y-auto hidden lg:block">
            {!active ? (
              <div className="p-5 text-sm text-muted-foreground">Selecione um bloco.</div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="p-5 space-y-5"
                >
                  <div>
                    <SectionLabel>Bloco selecionado</SectionLabel>
                    <div className="mt-2 flex items-center gap-2">
                      <span className={`text-xs font-bold px-2 py-1 rounded ${dynamicMeta[active.dynamic].bg} ${dynamicMeta[active.dynamic].text}`}>
                        {active.label || active.type}
                      </span>
                      {/* Action buttons */}
                      <div className="ml-auto flex items-center gap-1">
                        <button
                          onClick={() => duplicateBlock(active.id)}
                          className="p-1 rounded hover:bg-surface-2 transition text-muted-foreground hover:text-foreground"
                          title="Duplicar bloco"
                        >
                          <Files className="size-3.5" />
                        </button>
                        {confirmDeleteId === active.id ? (
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-red-400">Excluir?</span>
                            <button
                              onClick={() => deleteBlock(active.id)}
                              className="text-[10px] font-bold text-red-400 px-1.5 py-0.5 rounded hover:bg-red-500/15 transition"
                            >Sim</button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[10px] text-muted-foreground px-1.5 py-0.5 rounded hover:bg-surface-2 transition"
                            >Não</button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(active.id)}
                            className="p-1 rounded hover:bg-red-500/10 hover:text-red-400 transition text-muted-foreground"
                            title="Remover bloco"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <EditField label="Tom"       value={active.key}          onChange={v => updateActive({ key: v })} />
                    <EditField label="BPM"       value={String(active.bpm)}  type="number" onChange={v => updateActive({ bpm: Number(v) || active.bpm })} />
                    <EditField label="Compassos" value={String(active.bars)} type="number" onChange={v => updateActive({ bars: Number(v) || active.bars })} />
                    <ReadField label="Tipo"      value={active.type} />
                  </div>

                  <div>
                    <SectionLabel>Dinâmica</SectionLabel>
                    <div className="grid grid-cols-5 gap-1 mt-2">
                      {(Object.keys(dynamicMeta) as Dynamic[]).map(d => (
                        <button key={d}
                          onClick={() => updateActive({ dynamic: d })}
                          className={`h-8 rounded ${dynamicMeta[d].bar} ${d === active.dynamic ? "ring-2 ring-white/80" : "opacity-40 hover:opacity-80"} transition`}
                          title={dynamicMeta[d].label}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <SectionLabel>Instrumentação</SectionLabel>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {!active.instruments.length && <span className="text-xs text-muted-foreground italic">Nenhum definido</span>}
                      {active.instruments.map(ins => (
                        <span key={ins} className="text-[10px] font-medium px-2 py-1 rounded bg-surface-1 border border-border">{ins}</span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <SectionLabel>Playback / Clique</SectionLabel>
                    <div className="mt-2 space-y-2">
                      <Toggle label="Playback ativo"     on={active.playback} onToggle={() => updateActive({ playback: !active.playback })} />
                      <Toggle label="Clique no monitor"  on={active.click}    onToggle={() => updateActive({ click: !active.click })} />
                    </div>
                  </div>

                  {/* Block external link */}
                  <div>
                    <SectionLabel>Link externo</SectionLabel>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        value={active.blockLink ?? ""}
                        onChange={e => updateActive({ blockLink: e.target.value })}
                        placeholder="Drive, PDF, tablatura, partitura…"
                        className="flex-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-surface-1 border border-border focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 text-foreground placeholder:text-muted-foreground/50"
                        spellCheck={false}
                      />
                      {active.blockLink && (
                        <a
                          href={active.blockLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded hover:bg-surface-2 transition text-brand-cyan/70 hover:text-brand-cyan shrink-0"
                          title="Abrir link"
                        >
                          <ExternalLink className="size-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Instrument notes tabs */}
                  <div>
                    <SectionLabel>Notas técnicas</SectionLabel>
                    <div className="mt-2 flex gap-1 overflow-x-auto scrollbar-hide pb-1">
                      {INSTR_TABS.map(tab => {
                        const hasContent = tab.key === "geral"
                          ? !!(active.note)
                          : !!(active.instrumentNotes?.[tab.key]);
                        return (
                          <button
                            key={tab.key}
                            onClick={() => setInstrTab(tab.key)}
                            className={`relative px-2 py-1 rounded text-[10px] font-semibold whitespace-nowrap transition shrink-0 ${
                              instrTab === tab.key
                                ? "bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30"
                                : "bg-surface-1 text-muted-foreground hover:bg-surface-2 border border-transparent"
                            }`}
                          >
                            {tab.label}
                            {hasContent && (
                              <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-brand-cyan" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <textarea
                      key={instrTab + active.id}
                      value={
                        instrTab === "geral"
                          ? (active.note ?? "")
                          : (active.instrumentNotes?.[instrTab] ?? "")
                      }
                      onChange={e => {
                        if (instrTab === "geral") {
                          updateActive({ note: e.target.value });
                        } else {
                          updateActive({
                            instrumentNotes: {
                              ...(active.instrumentNotes ?? {}),
                              [instrTab]: e.target.value,
                            },
                          });
                        }
                      }}
                      placeholder={INSTR_TABS.find(t => t.key === instrTab)?.placeholder}
                      rows={4}
                      className="mt-2 w-full p-3 rounded-lg bg-surface-1 border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 resize-none leading-relaxed"
                    />
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </aside>
        </div>
      </div>

      {/* ── Snapshot dialog ── */}
      <AnimatePresence>
        {snapshotOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={e => { if (e.target === e.currentTarget) setSnapshotOpen(false); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-background border border-border rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold flex items-center gap-2"><Camera className="size-4 text-brand-cyan" /> Criar Snapshot</h2>
                <button onClick={() => setSnapshotOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Congela o estado atual de <strong>{song.title}</strong>. Restaurável a qualquer momento.
              </p>
              <form onSubmit={handleSnapshot} className="space-y-3">
                <label className="block">
                  <span className="text-xs font-medium text-muted-foreground">Nome do snapshot</span>
                  <input
                    value={snapshotLabel}
                    onChange={e => setSnapshotLabel(e.target.value)}
                    placeholder="Ex: Versão Show — Conferência Maio"
                    autoFocus
                    className="mt-1.5 w-full bg-surface-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-cyan/40"
                  />
                </label>
                {snapshotError && <p className="text-xs text-red-400">{snapshotError}</p>}
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setSnapshotOpen(false)}
                    className="flex-1 py-2 rounded-lg border border-border text-sm hover:bg-surface-1 transition">
                    Cancelar
                  </button>
                  <button type="submit"
                    className="flex-1 py-2 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand flex items-center justify-center gap-1.5">
                    <Camera className="size-3.5" /> Capturar
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Import Lyrics dialog ── */}
      <AnimatePresence>
        {importOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={e => { if (e.target === e.currentTarget) { setImportOpen(false); setImportText(""); } }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-background border border-border rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold flex items-center gap-2"><Upload className="size-4 text-brand-cyan" /> Importar Letra</h2>
                <button onClick={() => { setImportOpen(false); setImportText(""); }} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Cole a letra completa com marcadores de seção entre colchetes. O sistema detectará automaticamente as seções e criará os blocos.
              </p>
              <div className="mb-3 p-3 rounded-lg bg-surface-1/50 border border-border text-[10px] font-mono text-muted-foreground leading-relaxed">
                [Verso]<br />Tu me chamas sobre as águas…<br /><br />[Refrão]<br />Espírito Deus, sobre as águas guie-me…<br /><br />[Ponte]<br />Espírito guia-me…
              </div>
              <textarea
                value={importText}
                onChange={e => setImportText(e.target.value)}
                placeholder={"[Verso]\nTu me chamas sobre as águas\nOnde os pés podem falhar\n\n[Refrão]\nEspírito Deus, sobre as águas guie-me\n..."}
                rows={8}
                autoFocus
                className="w-full p-3 rounded-lg bg-surface-1 border border-border text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 resize-none leading-relaxed font-mono"
              />
              {importPreview.length > 0 && (
                <div className="mt-3 p-3 rounded-lg bg-brand-cyan/5 border border-brand-cyan/20">
                  <p className="text-[10px] font-semibold text-brand-cyan mb-2 uppercase tracking-wider">
                    {importPreview.length} seções detectadas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {importPreview.map((s, i) => (
                      <span key={i} className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-border">
                        {s.label} <span className="text-muted-foreground">({s.lines.length} linhas)</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => { setImportOpen(false); setImportText(""); }}
                  className="flex-1 py-2 rounded-lg border border-border text-sm hover:bg-surface-1 transition"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleImportLyrics}
                  disabled={importPreview.length === 0}
                  className="flex-1 py-2 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Upload className="size-3.5" /> Importar {importPreview.length > 0 ? `${importPreview.length} blocos` : ""}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Block Picker ── */}
      <AnimatePresence>
        {pickerOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={e => { if (e.target === e.currentTarget) setPickerOpen(false); }}
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="w-full max-w-xl bg-background border border-border rounded-2xl shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border">
                <div>
                  <h2 className="font-bold text-sm">Qual bloco deseja adicionar?</h2>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Inserido após o bloco selecionado · {blocks.length} blocos no arranjo
                  </p>
                </div>
                <button onClick={() => setPickerOpen(false)} className="text-muted-foreground hover:text-foreground transition">
                  <X className="size-4" />
                </button>
              </div>
              <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {BLOCK_PICKER_META.map(({ type: t, label, desc, icon: Icon }) => {
                  const d = BLOCK_DEFAULTS[t];
                  const m = dynamicMeta[d.dynamic];
                  return (
                    <motion.button
                      key={t}
                      whileHover={{ scale: 1.03, y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => { addBlock(t); setPickerOpen(false); }}
                      className={`relative flex flex-col items-start gap-2 p-3.5 rounded-xl border border-border ${m.bg} hover:border-brand-cyan/40 transition text-left group overflow-hidden`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className={`size-7 rounded-lg grid place-items-center bg-black/20`}>
                          <Icon className={`size-3.5 ${m.text}`} />
                        </div>
                        <span className={`text-[8px] font-mono uppercase tracking-widest ${m.text} opacity-70`}>
                          {d.bars}b
                        </span>
                      </div>
                      <div>
                        <div className="text-[11px] font-bold leading-none">{label}</div>
                        <div className="text-[9px] text-muted-foreground/80 mt-1 leading-tight">{desc}</div>
                      </div>
                      <div className={`absolute bottom-0 left-0 right-0 h-0.5 ${m.bar} opacity-50`} />
                    </motion.button>
                  );
                })}
              </div>
              <div className="px-5 pb-4 text-[10px] text-muted-foreground/50 text-center">
                Pressione Esc para fechar
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Share dialog ── */}
      <AnimatePresence>
        {shareOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={e => { if (e.target === e.currentTarget) setShareOpen(false); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-background border border-border rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold flex items-center gap-2"><Share2 className="size-4 text-brand-cyan" /> Compartilhar Arranjo</h2>
                <button onClick={() => setShareOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Compartilhe com sua banda. Eles poderão visualizar o arranjo em modo leitura, sem precisar de conta.
              </p>
              {/* Permanent link (Supabase-backed) */}
              <div className="mb-3">
                <p className="text-[10px] text-muted-foreground mb-1.5 font-medium">Link permanente</p>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-surface-1 border border-brand-cyan/20">
                  {(() => { const permUrl = `${window.location.origin}/song/${song?.id}`; return (<>
                    <span className="text-xs font-mono text-brand-cyan/80 flex-1 truncate">{permUrl}</span>
                    <button
                      onClick={() => { navigator.clipboard.writeText(permUrl); toast.success("Link copiado!"); }}
                      className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-2 hover:bg-surface-3 text-xs font-semibold transition"
                    >
                      <Copy className="size-3" /> Copiar
                    </button>
                  </>); })()}
                </div>
                <p className="text-[10px] text-muted-foreground/60 mt-1">Sempre atualizado. Requer conexão.</p>
              </div>
              {/* Static token link (works offline) */}
              <div>
                <p className="text-[10px] text-muted-foreground mb-1.5 font-medium">Link estático (snapshot)</p>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-surface-1 border border-border">
                  <span className="text-xs font-mono text-white/40 flex-1 truncate">{shareUrl}</span>
                  <button
                    onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success("Link copiado!"); }}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-2 hover:bg-surface-3 text-xs font-semibold transition"
                  >
                    <Copy className="size-3" /> Copiar
                  </button>
                </div>
                <p className="text-[10px] text-muted-foreground/60 mt-1">Dados embutidos no link. Funciona offline.</p>
              </div>
              <button
                onClick={() => setShareOpen(false)}
                className="mt-4 w-full py-2 rounded-lg border border-border text-sm hover:bg-surface-1 transition"
              >
                Fechar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Reference URL dialog ── */}
      <AnimatePresence>
        {refUrlOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={e => { if (e.target === e.currentTarget) setRefUrlOpen(false); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-background border border-border rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold flex items-center gap-2"><Link2 className="size-4 text-brand-cyan" /> Link de Referência</h2>
                <button onClick={() => setRefUrlOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Cole o link do YouTube ou Spotify desta música. Aparecerá como botão de referência no editor.
              </p>
              <input
                value={refUrlInput}
                onChange={e => setRefUrlInput(e.target.value)}
                placeholder="https://youtube.com/... ou spotify:..."
                autoFocus
                className="w-full bg-surface-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-cyan/40"
                spellCheck={false}
              />
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setRefUrlOpen(false)}
                  className="flex-1 py-2 rounded-lg border border-border text-sm hover:bg-surface-1 transition"
                >
                  Cancelar
                </button>
                {song.referenceUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      if (song) updateSong(song.id, { referenceUrl: undefined });
                      setSong(prev => prev ? { ...prev, referenceUrl: undefined } : prev);
                      setRefUrlOpen(false);
                      toast.success("Referência removida.");
                    }}
                    className="py-2 px-3 rounded-lg border border-red-500/30 text-red-400 text-sm hover:bg-red-500/10 transition"
                  >
                    Remover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const url = refUrlInput.trim();
                    if (song) updateSong(song.id, { referenceUrl: url || undefined });
                    setSong(prev => prev ? { ...prev, referenceUrl: url || undefined } : prev);
                    setRefUrlOpen(false);
                    if (url) toast.success("Referência salva.");
                  }}
                  className="flex-1 py-2 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand"
                >
                  Salvar
                </button>
              </div>
              {song.referenceUrl && (
                <a
                  href={song.referenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center gap-2 text-xs text-brand-cyan/70 hover:text-brand-cyan transition"
                >
                  <ExternalLink className="size-3" /> Abrir referência atual
                </a>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function SortableBlock({ block, isActive, onSelect, onDelete }: {
  block: ArrangementBlock; isActive: boolean;
  onSelect: () => void; onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const m = dynamicMeta[block.dynamic];
  const w = Math.max(96, block.bars * 12);
  return (
    <motion.div
      ref={setNodeRef}
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: isDragging ? 0.6 : 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.75, transition: { duration: 0.15 } }}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: isDragging ? undefined : transition,
        width: w,
        borderLeftColor: m.color,
        zIndex: isDragging ? 10 : 1,
      }}
      onClick={onSelect}
      className={`shrink-0 h-32 rounded-md ${m.bg} border-l-4 p-2.5 flex flex-col justify-between cursor-pointer group/block relative`}
    >
      <div className={`absolute inset-0 rounded-md ring-2 transition-all pointer-events-none ${
        isActive ? "ring-brand-cyan ring-offset-2 ring-offset-background shadow-lg" : "ring-transparent hover:ring-white/20"
      }`} />
      <button
        onClick={e => { e.stopPropagation(); onDelete(); }}
        className="absolute top-1.5 right-1.5 size-5 grid place-items-center rounded bg-black/40 text-white/50 hover:text-red-400 opacity-0 group-hover/block:opacity-100 transition z-10"
      >
        <X className="size-2.5" />
      </button>
      <div className="flex items-start justify-between">
        <div>
          <div className={`text-[9px] font-mono ${m.text}`}>{block.type}</div>
          <div className="text-[11px] font-bold tracking-tight mt-0.5 leading-none">{block.label || block.type}</div>
        </div>
        <button {...attributes} {...listeners} onClick={e => e.stopPropagation()}
          className="size-5 grid place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-white/10 cursor-grab active:cursor-grabbing">
          <GripVertical className="size-3" />
        </button>
      </div>
      <div className="space-y-1">
        {block.chords && (
          <div className="text-[9px] font-mono text-brand-cyan/60 truncate">
            {block.chords.replace(/\[[^\]]+\]/g, c => c.slice(1,-1)+" ")}
          </div>
        )}
        {(() => {
          const firstLyric = (block.lyrics ?? []).find(l => l.trim() && !l.startsWith("["));
          if (firstLyric) return <div className="text-[9px] text-foreground/70 line-clamp-2 leading-tight italic">{firstLyric}</div>;
          if (block.note) return <div className="text-[9px] text-foreground/50 line-clamp-2 leading-tight">{block.note}</div>;
          return null;
        })()}
        <div className="flex justify-between items-end text-[9px] font-mono text-muted-foreground">
          <span>{block.bars}b · {block.key}</span>
          <div className="flex gap-0.5">
            {block.cues    && <span className="size-1 rounded-full bg-brand-royal/70" title="cues" />}
            {block.click   && <span className="size-1 rounded-full bg-brand-cyan"  title="clique" />}
            {block.playback && <span className="size-1 rounded-full bg-brand-royal" title="playback" />}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-2 text-muted-foreground">{children}</span>;
}
function SectionLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`text-[10px] uppercase tracking-widest text-muted-foreground font-semibold ${className}`}>{children}</div>;
}
function ReadField({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-lg bg-surface-1 border border-border">
      <div className="text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="text-sm font-mono text-foreground mt-0.5">{value}</div>
    </div>
  );
}
function EditField({ label, value, type = "text", onChange }: { label: string; value: string; type?: string; onChange: (v: string) => void }) {
  return (
    <div className="p-2.5 rounded-lg bg-surface-1 border border-border focus-within:ring-1 focus-within:ring-brand-cyan/40">
      <div className="text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <input type={type} value={value} onChange={e => onChange(e.target.value)}
        className="text-sm font-mono text-foreground mt-0.5 w-full bg-transparent focus:outline-none" />
    </div>
  );
}
function Toggle({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle}
      className="w-full flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-surface-1 border border-border hover:bg-surface-2 transition">
      <span>{label}</span>
      <span className={`relative w-8 h-4 rounded-full transition ${on ? "bg-gradient-brand" : "bg-surface-3"}`}>
        <span className={`absolute top-0.5 size-3 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}
