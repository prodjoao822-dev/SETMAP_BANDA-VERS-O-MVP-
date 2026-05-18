import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { AppShell } from "@/components/app/AppShell";
import {
  getSongs, getSnapshots, getActivity, deleteSong, getSetlists,
  type Snapshot, type ActivityEntry, type Setlist,
} from "@/lib/db";
import { toast } from "sonner";
import type { Song } from "@/lib/mock-data";
import { dynamicMeta } from "@/lib/mock-data";
import { useAuth } from "@/lib/auth-context";
import { useState, useEffect } from "react";
import {
  Music2, TrendingUp, Camera, Play, Trash2,
  ListMusic, ChevronRight, Plus, Calendar,
} from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Setmap Band" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();

  const [songs, setSongs] = useState<Song[]>([]);
  const [snaps, setSnaps] = useState<Snapshot[]>([]);
  const [acts, setActs] = useState<ActivityEntry[]>([]);
  const [setlists, setSetlists] = useState<Setlist[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function reload() {
    setSongs(getSongs());
    setSnaps(getSnapshots());
    setActs(getActivity().slice(0, 6));
    setSetlists(getSetlists().slice(0, 3));
  }

  useEffect(() => {
    reload();
    window.addEventListener("setmap:sync", reload);
    window.addEventListener("setmap:activity", reload);
    return () => {
      window.removeEventListener("setmap:sync", reload);
      window.removeEventListener("setmap:activity", reload);
    };
  }, []);

  function handleDelete(id: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const song = songs.find(s => s.id === id);
    deleteSong(id);
    setDeletingId(null);
    reload();
    toast.success(`"${song?.title ?? "Música"}" removida.`);
  }

  const totalBlocks = songs.reduce((a, s) => a + s.blocks.length, 0);

  function formatDate(dateStr: string) {
    if (!dateStr) return "";
    try {
      return new Date(dateStr + "T00:00:00").toLocaleDateString("pt-BR", {
        day: "2-digit", month: "short",
      });
    } catch { return ""; }
  }

  return (
    <AppShell title="Dashboard">
      <div className="p-6 md:p-8 max-w-[1400px] mx-auto space-y-8">

        {/* Welcome */}
        {user && (
          <div className="text-sm text-muted-foreground">
            Bem-vindo de volta, <span className="font-semibold text-foreground">{user.name}</span> 👋
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Músicas mapeadas", value: String(songs.length), trend: `${totalBlocks} blocos`, icon: Music2 },
            { label: "Setlists ativas", value: String(getSetlists().length), trend: "repertórios", icon: ListMusic },
            { label: "Snapshots", value: String(snaps.length), trend: "versões salvas", icon: Camera },
            { label: "Dinâmicas", value: "5", trend: "quiet → peak", icon: TrendingUp },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="p-5 rounded-xl bg-surface-1/40 border border-border hover:border-brand-cyan/30 transition group"
            >
              <div className="flex items-start justify-between">
                <s.icon className="size-4 text-muted-foreground group-hover:text-brand-cyan transition" />
                <span className="text-[10px] font-mono text-brand-cyan truncate max-w-28">{s.trend}</span>
              </div>
              <div className="mt-4">
                <div className="text-3xl font-bold tracking-tight">{s.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left: Songs + Setlists */}
          <div className="lg:col-span-2 space-y-6">

            {/* Songs */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-tight">Músicas ({songs.length})</h2>
              </div>

              {songs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-surface-1/10 p-10 text-center">
                  <Music2 className="size-10 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm font-medium text-muted-foreground">Nenhuma música ainda</p>
                  <p className="text-xs text-muted-foreground/60 mt-1 mb-4">
                    Crie sua primeira música para começar a mapear os arranjos.
                  </p>
                  <p className="text-xs text-muted-foreground/40">
                    Clique em <strong className="text-muted-foreground">Nova Música</strong> no topo
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-surface-1/30 overflow-hidden">
                  <div className="grid grid-cols-12 px-4 py-2.5 border-b border-border text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
                    <div className="col-span-5">Música</div>
                    <div className="col-span-2">Tom</div>
                    <div className="col-span-2">BPM</div>
                    <div className="col-span-2 hidden sm:block">Blocos</div>
                    <div className="col-span-1" />
                  </div>
                  {songs.map(s => (
                    <motion.div key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <Link
                        to="/editor/$songId"
                        params={{ songId: s.id }}
                        className="grid grid-cols-12 px-4 py-3 items-center border-b border-border last:border-0 hover:bg-surface-2/40 transition group"
                      >
                        <div className="col-span-5 flex items-center gap-3 min-w-0">
                          <div className="size-9 rounded-md bg-brand-royal/20 ring-1 ring-brand-royal/30 grid place-items-center group-hover:bg-gradient-brand transition shrink-0">
                            <Play className="size-3.5 text-brand-cyan group-hover:text-white transition" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{s.title}</div>
                            <div className="text-[11px] text-muted-foreground truncate">{s.artist}</div>
                          </div>
                        </div>
                        <div className="col-span-2 text-xs font-mono text-muted-foreground">{s.key}</div>
                        <div className="col-span-2 text-xs font-mono text-muted-foreground">{s.bpm}</div>
                        <div className="col-span-2 hidden sm:block text-xs font-mono text-muted-foreground">
                          {s.blocks.length > 0 ? `${s.blocks.length} bl.` : <span className="text-muted-foreground/30">—</span>}
                        </div>
                        <div className="col-span-1 flex justify-end gap-1">
                          <button
                            onClick={e => { e.preventDefault(); e.stopPropagation(); setDeletingId(s.id); }}
                            className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-red-500/10 hover:text-red-400 transition text-muted-foreground"
                            title="Excluir música"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Setlists preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-tight">Setlists recentes</h2>
                <Link to="/setlists" className="text-xs text-muted-foreground hover:text-foreground transition flex items-center gap-1">
                  Ver todas <ChevronRight className="size-3" />
                </Link>
              </div>
              {setlists.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-surface-1/10 p-6 text-center">
                  <p className="text-xs text-muted-foreground">Nenhuma setlist criada.</p>
                  <Link to="/setlists" className="mt-2 inline-flex items-center gap-1.5 text-xs text-brand-cyan hover:underline">
                    <Plus className="size-3" /> Criar setlist
                  </Link>
                </div>
              ) : (
                <div className="grid sm:grid-cols-3 gap-3">
                  {setlists.map(sl => (
                    <Link
                      key={sl.id}
                      to="/setlists/$id"
                      params={{ id: sl.id }}
                      className="group p-4 rounded-xl border border-border bg-surface-1/30 hover:border-brand-cyan/30 hover:bg-surface-1/60 transition"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <ListMusic className="size-3.5 text-brand-cyan" />
                        <span className="text-xs font-semibold truncate">{sl.name}</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                        <span>{sl.songIds.length} músicas</span>
                        {sl.date && <span className="flex items-center gap-1"><Calendar className="size-2.5" />{formatDate(sl.date)}</span>}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Snapshots */}
            {snaps.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold tracking-tight">Snapshots recentes</h2>
                  <Link to="/snapshots" className="text-xs text-muted-foreground hover:text-foreground transition flex items-center gap-1">
                    Ver todos <ChevronRight className="size-3" />
                  </Link>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {snaps.slice(0, 4).map(sn => (
                    <div key={sn.id} className="p-4 rounded-xl border border-border bg-surface-1/30 hover:border-brand-cyan/30 transition">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase tracking-widest text-brand-cyan">{sn.song} · {sn.version}</div>
                          <div className="text-sm font-semibold mt-1 truncate">{sn.label}</div>
                          <div className="text-[11px] text-muted-foreground mt-1">{sn.author} · {sn.date}</div>
                        </div>
                        <Camera className="size-4 text-muted-foreground shrink-0" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Activity + Dynamics */}
          <div className="space-y-6">
            <div>
              <h2 className="text-sm font-semibold tracking-tight mb-3">Atividade recente</h2>
              <div className="rounded-xl border border-border bg-surface-1/30 p-4 space-y-3">
                {acts.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-3">Sem atividade ainda.</p>
                ) : acts.map(a => (
                  <div key={a.id} className="flex items-start gap-3">
                    <div className="size-7 rounded-full bg-gradient-brand grid place-items-center text-[10px] font-bold text-white shrink-0">
                      {a.who[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs leading-relaxed">
                        <span className="font-semibold">{a.who}</span>{" "}
                        <span className="text-muted-foreground">{a.what}</span>{" "}
                        <span className="font-medium text-brand-cyan">{a.target}</span>
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">{a.when}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold tracking-tight mb-3">Paleta de dinâmicas</h2>
              <div className="rounded-xl border border-border bg-surface-1/30 p-4 space-y-2">
                {Object.entries(dynamicMeta).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-3 text-xs">
                    <span className={`size-3 rounded ${v.bar}`} />
                    <span className="font-medium flex-1">{v.label}</span>
                    <span className="font-mono text-[10px] text-muted-foreground uppercase">{k}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete song confirm */}
      <AnimatePresence>
        {deletingId && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setDeletingId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-background border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-bold mb-1">Excluir música?</h3>
              <p className="text-sm text-muted-foreground mb-5">
                <strong>"{songs.find(s => s.id === deletingId)?.title}"</strong> e todos os snapshots vinculados serão removidos permanentemente.
              </p>
              <div className="flex gap-2">
                <button onClick={() => setDeletingId(null)}
                  className="flex-1 py-2 rounded-lg border border-border text-sm hover:bg-surface-1 transition">
                  Cancelar
                </button>
                <button
                  onClick={e => { handleDelete(deletingId, e as React.MouseEvent); }}
                  className="flex-1 py-2 rounded-lg bg-red-500/80 hover:bg-red-500 text-white text-sm font-semibold transition flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="size-3.5" /> Excluir
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
