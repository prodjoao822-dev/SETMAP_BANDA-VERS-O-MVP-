import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { getSetlists, createSetlist, deleteSetlist, getSongs, type Setlist } from "@/lib/db";
import type { Song } from "@/lib/mock-data";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ListMusic, Plus, Trash2, Calendar, Music2, ChevronRight, X, Maximize2 } from "lucide-react";

export const Route = createFileRoute("/setlists/")({
  head: () => ({ meta: [{ title: "Setlists — Setmap Band" }] }),
  component: SetlistsPage,
});

function SetlistsPage() {
  const navigate = useNavigate();
  const [setlists, setSetlists] = useState<Setlist[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", date: "", notes: "" });
  const [formError, setFormError] = useState("");

  function reload() {
    setSetlists(getSetlists());
    setSongs(getSongs());
  }

  useEffect(() => {
    reload();
    window.addEventListener("setmap:sync", reload);
    return () => window.removeEventListener("setmap:sync", reload);
  }, []);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { setFormError("Informe o nome da setlist."); return; }
    const sl = createSetlist({
      name: form.name.trim(),
      description: form.description.trim(),
      date: form.date,
      notes: form.notes.trim(),
      songIds: [],
    });
    setCreateOpen(false);
    setForm({ name: "", description: "", date: "", notes: "" });
    setFormError("");
    reload();
    toast.success(`Setlist "${sl.name}" criada.`);
    navigate({ to: "/setlists/$id", params: { id: sl.id } });
  }

  function handleDelete(id: string) {
    const sl = setlists.find(s => s.id === id);
    deleteSetlist(id);
    setDeletingId(null);
    reload();
    toast.success(`"${sl?.name ?? "Setlist"}" removida.`);
  }

  function songCount(sl: Setlist) {
    return sl.songIds.filter(id => songs.find(s => s.id === id)).length;
  }

  function formatDate(dateStr: string) {
    if (!dateStr) return null;
    try {
      return new Date(dateStr + "T00:00:00").toLocaleDateString("pt-BR", {
        day: "2-digit", month: "short", year: "numeric",
      });
    } catch { return dateStr; }
  }

  function getFirstSongId(sl: Setlist): string | null {
    return sl.songIds.find(id => songs.find(s => s.id === id)) ?? null;
  }

  return (
    <AppShell title="Setlists">
      <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Setlists</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Organize músicas por culto, evento ou ministração.
            </p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand hover:translate-y-[-1px] transition-transform"
          >
            <Plus className="size-4" /> Nova Setlist
          </button>
        </div>

        {/* Grid */}
        {setlists.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-dashed border-border bg-surface-1/10 p-16 text-center"
          >
            <ListMusic className="size-14 text-muted-foreground/15 mx-auto mb-4" />
            <p className="text-sm font-semibold text-muted-foreground">Nenhuma setlist ainda</p>
            <p className="text-xs text-muted-foreground/60 mt-1.5 mb-6 max-w-xs mx-auto">
              Crie sua primeira setlist para organizar o repertório do próximo culto ou evento.
            </p>
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand"
            >
              <Plus className="size-4" /> Criar primeira setlist
            </button>
          </motion.div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {setlists.map((sl, i) => {
                const firstSong = getFirstSongId(sl);
                return (
                  <motion.div
                    key={sl.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: i * 0.04 }}
                    className="group relative"
                  >
                    <Link
                      to="/setlists/$id"
                      params={{ id: sl.id }}
                      className="block p-5 rounded-xl border border-border bg-surface-1/30 hover:bg-surface-1/60 hover:border-brand-cyan/30 transition-all"
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="size-10 rounded-lg bg-gradient-to-br from-brand-royal/30 to-brand-cyan/20 border border-brand-royal/20 grid place-items-center shrink-0">
                          <ListMusic className="size-4 text-brand-cyan" />
                        </div>
                        <ChevronRight className="size-4 text-muted-foreground mt-1 opacity-0 group-hover:opacity-100 transition" />
                      </div>

                      <h3 className="font-bold text-sm truncate">{sl.name}</h3>
                      {sl.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{sl.description}</p>
                      )}

                      <div className="flex items-center gap-3 mt-4 text-[10px] font-mono text-muted-foreground">
                        {sl.date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="size-3" />
                            {formatDate(sl.date)}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Music2 className="size-3" />
                          {songCount(sl)} {songCount(sl) === 1 ? "música" : "músicas"}
                        </span>
                      </div>

                      {sl.songIds.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {sl.songIds.slice(0, 3).map(id => {
                            const s = songs.find(s => s.id === id);
                            return s ? (
                              <span key={id} className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-surface-2 border border-border truncate max-w-[110px]">
                                {s.title}
                              </span>
                            ) : null;
                          })}
                          {sl.songIds.length > 3 && (
                            <span className="text-[9px] text-muted-foreground px-1.5 py-0.5">
                              +{sl.songIds.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </Link>

                    {/* Quick actions */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      {firstSong && (
                        <Link
                          to="/stage/$songId"
                          params={{ songId: firstSong }}
                          search={{ sl: sl.id, si: 0 }}
                          onClick={e => e.stopPropagation()}
                          className="size-7 grid place-items-center rounded-lg hover:bg-brand-cyan/10 hover:text-brand-cyan text-muted-foreground transition"
                          title="Modo Palco"
                        >
                          <Maximize2 className="size-3.5" />
                        </Link>
                      )}
                      <button
                        onClick={e => { e.preventDefault(); e.stopPropagation(); setDeletingId(sl.id); }}
                        className="size-7 grid place-items-center rounded-lg hover:bg-red-500/10 hover:text-red-400 text-muted-foreground transition"
                        title="Excluir setlist"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Create dialog */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={e => { if (e.target === e.currentTarget) { setCreateOpen(false); setFormError(""); } }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-background border border-border rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <ListMusic className="size-4 text-brand-cyan" /> Nova Setlist
                </h2>
                <button onClick={() => { setCreateOpen(false); setFormError(""); }} className="text-muted-foreground hover:text-foreground">
                  <X className="size-4" />
                </button>
              </div>
              <form onSubmit={handleCreate} className="space-y-3">
                <label className="block">
                  <span className="text-xs font-medium text-muted-foreground">Nome *</span>
                  <input
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="Ex: Culto Domingo AM, Conferência Jovens…"
                    autoFocus
                    className="mt-1.5 w-full bg-surface-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-cyan/40"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-muted-foreground">Data</span>
                    <input
                      type="date"
                      value={form.date}
                      onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                      className="mt-1.5 w-full bg-surface-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-cyan/40"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-muted-foreground">Descrição</span>
                    <input
                      value={form.description}
                      onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                      placeholder="Culto AM, Conferência…"
                      className="mt-1.5 w-full bg-surface-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-cyan/40"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-xs font-medium text-muted-foreground">Observações do time</span>
                  <textarea
                    value={form.notes}
                    onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                    placeholder="Tom geral, BPM médio, instruções para músicos…"
                    rows={2}
                    className="mt-1.5 w-full bg-surface-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 resize-none"
                  />
                </label>
                {formError && <p className="text-xs text-red-400">{formError}</p>}
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => { setCreateOpen(false); setFormError(""); }}
                    className="flex-1 py-2.5 rounded-lg border border-border text-sm hover:bg-surface-1 transition">
                    Cancelar
                  </button>
                  <button type="submit"
                    className="flex-1 py-2.5 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand">
                    Criar e Abrir
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
              <h3 className="font-bold mb-1">Excluir setlist?</h3>
              <p className="text-sm text-muted-foreground mb-5">
                <strong>"{setlists.find(s => s.id === deletingId)?.name}"</strong> será removida permanentemente.
              </p>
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
    </AppShell>
  );
}
