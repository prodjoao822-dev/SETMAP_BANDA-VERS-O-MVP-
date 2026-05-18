export type Dynamic = "quiet" | "soft" | "mid" | "strong" | "peak";

export interface ArrangementBlock {
  id: string;
  type: "INTRO" | "VERSE" | "PRE" | "CHORUS" | "BRIDGE" | "MINISTRAÇÃO" | "INSTRUMENTAL" | "OUTRO";
  label?: string;
  bars: number;
  key: string;
  bpm: number;
  dynamic: Dynamic;
  note?: string;
  instruments: string[];
  click: boolean;
  playback: boolean;
  lyrics?: string[];
  cues?: string;
  chords?: string;
  instrumentNotes?: Record<string, string>;
  blockLink?: string;
}

export interface Setlist {
  id: string;
  name: string;
  description: string;
  date: string;
  songIds: string[];
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  key: string;
  bpm: number;
  duration: string;
  updated: string;
  blocks: ArrangementBlock[];
  referenceUrl?: string;
}

export const dynamicMeta: Record<Dynamic, { label: string; color: string; bar: string; bg: string; text: string }> = {
  quiet:  { label: "Quiet",  color: "var(--dyn-quiet)",  bar: "bg-dyn-quiet",  bg: "bg-dyn-quiet/15",  text: "text-dyn-quiet" },
  soft:   { label: "Soft",   color: "var(--dyn-soft)",   bar: "bg-dyn-soft",   bg: "bg-dyn-soft/15",   text: "text-dyn-soft" },
  mid:    { label: "Mid",    color: "var(--dyn-mid)",    bar: "bg-dyn-mid",    bg: "bg-dyn-mid/15",    text: "text-dyn-mid" },
  strong: { label: "Strong", color: "var(--dyn-strong)", bar: "bg-dyn-strong", bg: "bg-dyn-strong/20", text: "text-dyn-strong" },
  peak:   { label: "Peak",   color: "var(--dyn-peak)",   bar: "bg-dyn-peak",   bg: "bg-dyn-peak/20",   text: "text-dyn-peak" },
};

export const songs: Song[] = [
  {
    id: "oceanos",
    title: "Oceanos",
    artist: "Hillsong / Ana Nóbrega",
    key: "B",
    bpm: 72,
    duration: "8:42",
    updated: "há 2h",
    blocks: [
      { id: "b1", type: "INTRO", bars: 8, key: "B", bpm: 72, dynamic: "quiet", note: "Pads ambiente + delay shimmer", instruments: ["Keys 1", "Pad"], click: true, playback: true, lyrics: ["[ Pad ambiente. Esperar 8 compassos ]"] },
      { id: "b2", type: "VERSE", label: "Verso 1", bars: 16, key: "B", bpm: 72, dynamic: "soft", note: "Apenas piano e voz. Bateria em vassourinha.", instruments: ["Keys 1", "Voz"], click: true, playback: false, lyrics: ["Tu me chamas sobre as águas", "Onde os pés podem falhar", "Lá me encontro contigo", "E minha fé se renovará"] },
      { id: "b3", type: "PRE", label: "Pré", bars: 8, key: "B", bpm: 72, dynamic: "mid", note: "Bumbo entra. Build subindo.", instruments: ["Drums", "Bass", "Keys"], click: true, playback: true, lyrics: ["No teu chamado eu vou", "Pra além dos meus pés"] },
      { id: "b4", type: "CHORUS", label: "Refrão", bars: 16, key: "B", bpm: 72, dynamic: "peak", note: "Banda completa. Reverb shimmer ON.", instruments: ["Drums", "Bass", "Keys", "GTR1", "GTR2", "Voz"], click: true, playback: true, lyrics: ["Espírito Deus, sobre as águas guie-me", "Aonde minha fé esteja sem fronteiras", "Em meio às ondas Tu serás meu Rei", "Eu vou te seguir Senhor"] },
      { id: "b5", type: "VERSE", label: "Verso 2", bars: 16, key: "B", bpm: 72, dynamic: "soft", note: "Voltar ao soft. Cortar GTR2.", instruments: ["Keys", "Drums soft", "Voz"], click: true, playback: false, lyrics: ["Tua graça me alcança", "Mesmo em meio à tempestade"] },
      { id: "b6", type: "CHORUS", label: "Refrão x2", bars: 16, key: "B", bpm: 72, dynamic: "peak", note: "Repete refrão. Modular para C# no fim.", instruments: ["Full band"], click: true, playback: true, lyrics: ["Espírito Deus, sobre as águas guie-me"] },
      { id: "b7", type: "BRIDGE", label: "Ponte", bars: 24, key: "C#", bpm: 72, dynamic: "strong", note: "Modulação. Entrar com voz a capella, banda sobe gradual.", instruments: ["Voz", "Pad", "Drums build"], click: true, playback: true, lyrics: ["Espírito guia-me, sobre as águas", "Onde quer que Tu me chames"] },
      { id: "b8", type: "MINISTRAÇÃO", bars: 32, key: "C#", bpm: 72, dynamic: "mid", note: "Aberto. Líder conduz. Sem clique se necessário.", instruments: ["Pad", "Keys soft"], click: false, playback: false, lyrics: ["[ Espaço de ministração ]"] },
      { id: "b9", type: "OUTRO", bars: 8, key: "C#", bpm: 72, dynamic: "quiet", note: "Fade pads. Última nota sustida.", instruments: ["Pad"], click: false, playback: false, lyrics: ["[ Fade ]"] },
    ],
  },
  { id: "graca", title: "Graça Sublime", artist: "Casa Worship", key: "G", bpm: 68, duration: "6:12", updated: "ontem", blocks: [] },
  { id: "rei", title: "Reina em Mim", artist: "Diante do Trono", key: "D", bpm: 80, duration: "5:48", updated: "3 dias", blocks: [] },
  { id: "santo", title: "Santo Espírito", artist: "Laura Souguellis", key: "A", bpm: 74, duration: "7:20", updated: "5 dias", blocks: [] },
  { id: "lugar", title: "Lugar Secreto", artist: "Gabriela Rocha", key: "E", bpm: 70, duration: "6:55", updated: "1 sem", blocks: [] },
];

export const snapshots = [
  { id: "s1", song: "Oceanos", label: "Versão Show — Conferência Maio", version: "v4", date: "12 Mai 2026", author: "Lucas (Líder)" },
  { id: "s2", song: "Oceanos", label: "Ensaio Quinta", version: "v3", date: "08 Mai 2026", author: "Lucas" },
  { id: "s3", song: "Graça Sublime", label: "Arranjo Acústico", version: "v2", date: "06 Mai 2026", author: "Mariana" },
  { id: "s4", song: "Reina em Mim", label: "Versão Modulada C→D", version: "v1", date: "04 Mai 2026", author: "Pedro" },
];

export const setlists: Setlist[] = [
  {
    id: "sl1",
    name: "Culto Domingo AM",
    description: "Culto da manhã — abertura e adoração",
    date: "2026-05-18",
    songIds: ["oceanos", "graca", "santo"],
    notes: "Iniciar suave, crescer no refrão de Oceanos. BPM médio: 72.",
    createdAt: Date.now() - 86400000 * 3,
    updatedAt: Date.now() - 86400000 * 3,
  },
  {
    id: "sl2",
    name: "Conferência Jovens",
    description: "Set completo — noite de abertura",
    date: "2026-05-25",
    songIds: ["oceanos", "rei", "lugar"],
    notes: "Alta energia. Modulação entre Oceanos e Reina em Mim. Verificar PA antes.",
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  },
];

export const activity = [
  { id: "a1", who: "Mariana", what: "atualizou o refrão de", target: "Oceanos", when: "agora" },
  { id: "a2", who: "Pedro",   what: "criou snapshot em",      target: "Reina em Mim", when: "12min" },
  { id: "a3", who: "Lucas",   what: "adicionou nota técnica em", target: "Santo Espírito", when: "1h" },
  { id: "a4", who: "Você",    what: "abriu modo palco de",    target: "Oceanos", when: "2h" },
  { id: "a5", who: "Mariana", what: "modulou a ponte em",     target: "Graça Sublime", when: "ontem" },
];