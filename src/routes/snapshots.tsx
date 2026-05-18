import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import {
  getSnapshots, deleteSnapshot, restoreSnapshot, getSongs, createSnapshot,
  type Snapshot,
} from "@/lib/db";
import { toast } from "sonner";
import type { Song } from "@/lib/mock-data";
import { useAuth } from "@/lib/auth-context";
import { Camera, GitBranch, RotateCcw, Eye, Trash2, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

export const Route = createFileRoute("/snapshots")({
  head: () => ({ meta: [{ title: "Snapshots — Setmap Band" }] }),
  component: SnapshotsPage,
});

function SnapshotsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [snaps, setSnaps] = useState<Snapshot[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [capturarOpen, setCapturarOpen] = useState(false);
  const [capSongId, setCapSongId] = useState("");
  const [capLabel, setCapLabel] = useState("");
  const [capError, setCapError] = useState("");

  function reload() {
    setSnaps(getSnapshots());
    setSongs(getSongs());
  }

  useEffect(() => {
    reload();
    window.addEventListener("setmap:sync", reload);
    return () => window.removeEventListener("setmap:sync", reload);
  }, []);

  function handleDelete(id: string) {
    const snap = snaps.find(s => s.id === id);
    deleteSnapshot(id);
    setDeletingId(null);
    reload();
    toast.success(`Snapshot "${snap?.label ?? ""}" removido.`);
  }

  function handleRestore(snap: Snapshot) {
    restoreSnapshot(snap.id);
    toast.success(`Arranjo restaurado para "${snap.label}".`);
    navigate({ to: "/editor/$songId", params: { songId: snap.songId } });
  }

  function handleCapturar(e: React.FormEvent) {
    e.preventDefault();
    if (!capSongId) { setCapError("Selecione uma música."); return; }
    if (!capLabel.trim()) { setCapError("Informe um nome para o snapshot."); return; }
    if (!user) return;
    createSnapshot(capSongId, capLabel.trim(), user.name);
    setCapturarOpen(false);
    setCapLabel("");
    setCapSongId("");
    setCapError("");
    reload();
    toast.success(`Snapshot "${capLabel.trim()}" capturado.`);
  }

  return (
    <AppShell title="Snapshots">
      <div className="p-6 md:p-8 max-w-[1400px] mx-auto">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Versões do arranjo</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Cada snapshot congela o estado completo de um arranjo. Volte para qualquer versão.
            </p>
          </div>
          <button
            onClick={() => setCapturarOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-gradient-brand text-white text-xs font-semibold glow-brand"
          >
            <Camera className="size-3.5" /> Capturar agora
          </button>
        </div>

        {snaps.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground">
            <GitBranch className="size-10 mb-3 opacity-30" />
            <p className="text-sm">Nenhum snapshot ainda.</p>
            <p className="text-xs mt-1">Abra o editor de uma música e clique em "Snapshot" para salvar uma versão.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {snaps.map((sn, i) => (
              <motion.div
                key={sn.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.4) }}
                className="p-5 rounded-xl border border-border bg-surface-1/30 hover:border-brand-cyan/30 transition group"
              >
                <div className="flex items-start justify-between">
                  <div className="size-9 rounded-md bg-brand-royal/20 ring-1 ring-brand-royal/30 grid place-items-center">
                    <GitBranch className="size-4 text-brand-cyan" />
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-2 text-muted-foreground">{sn.version}</span>
                </div>
                <div className="mt-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-brand-cyan">{sn.song}</div>
                  <div className="text-base font-semibold mt-1">{sn.label}</div>
                  <div className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
                    <span>por {sn.author}</span>
                    <span className="text-muted-foreground/40">·</span>
                    <span>{sn.date}</span>
                  </div>
                  {sn.blocks.length > 0 && (
                    <div className="mt-2 flex gap-0.5">
                      {sn.blocks.map(b => (
                        <div
                          key={b.id}
                          style={{ flex: b.bars }}
                          className={`h-1 rounded-full opacity-60 bg-dyn-${b.dynamic}`}
                          title={b.label || b.type}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-border flex gap-2">
                  <button
                    onClick={() => navigate({ to: "/editor/$songId", params: { songId: sn.songId } })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-surface-2 hover:bg-surface-3 text-[11px] font-medium transition"
                  >
                    <Eye className="size-3" /> Ver
                  </button>
                  <button
                    onClick={() => handleRestore(sn)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-surface-2 hover:bg-brand-royal/20 hover:text-brand-cyan text-[11px] font-medium transition"
                  >
                    <RotateCcw className="size-3" /> Restaurar
                  </button>
                  <button
                    onClick={() => setDeletingId(sn.id)}
                    className="inline-flex items-center justify-center px-2 py-1.5 rounded-md bg-surface-2 hover:bg-red-500/10 hover:text-red-400 text-[11px] transition"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirm */}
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
              <h3 className="font-bold mb-1">Excluir snapshot?</h3>
              <p className="text-sm text-muted-foreground mb-5">Esta versão será removida permanentemente.</p>
              <div className="flex gap-2">
                <button onClick={() => setDeletingId(null)}
                  className="flex-1 py-2 rounded-lg border border-border text-sm hover:bg-surface-1 transition">
                  Cancelar
                </button>
                <button onClick={() => handleDelete(deletingId)}
                  className="flex-1 py-2 rounded-lg bg-red-500/80 hover:bg-red-500 text-white text-sm font-semibold transition flex items-center justify-center gap-1.5">
                  <Trash2 className="size-3.5" /> Excluir
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Capturar snapshot dialog */}
      <AnimatePresence>
        {capturarOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={e => { if (e.target === e.currentTarget) setCapturarOpen(false); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-background border border-border rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold flex items-center gap-2"><Camera className="size-4 text-brand-cyan" /> Capturar Snapshot</h2>
                <button onClick={() => setCapturarOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
              </div>
              <form onSubmit={handleCapturar} className="space-y-3">
                <label className="block">
                  <span className="text-xs font-medium text-muted-foreground">Música</span>
                  <select
                    value={capSongId} onChange={e => setCapSongId(e.target.value)}
                    className="mt-1.5 w-full bg-surface-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 text-foreground"
                  >
                    <option value="">Selecione uma música…</option>
                    {songs.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-muted-foreground">Nome do snapshot</span>
                  <input
                    value={capLabel} onChange={e => setCapLabel(e.target.value)}
                    placeholder="Ex: Versão Domingo — 18 Mai"
                    autoFocus
                    className="mt-1.5 w-full bg-surface-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-cyan/40"
                  />
                </label>
                {capError && <p className="text-xs text-red-400">{capError}</p>}
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setCapturarOpen(false)}
                    className="flex-1 py-2 rounded-lg border border-border text-sm hover:bg-surface-1 transition">
                    Cancelar
                  </button>
                  <button type="submit"
                    className="flex-1 py-2 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand">
                    Capturar
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
