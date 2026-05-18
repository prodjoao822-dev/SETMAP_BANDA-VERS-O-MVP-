import { createFileRoute, Link, useParams, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import {
  getSetlistById, updateSetlist, deleteSetlist, getSongs,
  type Setlist,
} from "@/lib/db";
import type { Song } from "@/lib/mock-data";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Music2, Trash2, ArrowUp, ArrowDown, Plus, ChevronLeft,
  Edit2, Check, X, ListMusic, Maximize2, Calendar,
} from "lucide-react";

export const Route = createFileRoute("/setlists/$id")({
  head: () => ({ meta: [{ title: "Setlist — Setmap Band" }] }),
  component: SetlistDetailPage,
});

function SetlistDetailPage() {
  const { id } = useParams({ from: "/setlists/$id" });
  const navigate = useNavigate();

  const [setlist, setSetlist] = useState<Setlist | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  function reload() {
    const sl = getSetlistById(id);
    if (!sl) { navigate({ to: "/setlists" }); return; }
    setSetlist(sl);
    setNameValue(sl.name);
    setSongs(getSongs());
  }

  useEffect(() => {
    reload();
    window.addEventListener("setmap:sync", reload);
    return () => window.removeEventListener("setmap:sync", reload);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function saveField<K extends keyof Setlist>(field: K, value: Setlist[K]) {
    if (!setlist) return;
    updateSetlist(id, { [field]: value });
    reload();
  }

  function saveName() {
    const val = nameValue.trim();
    if (!val) { setNameValue(setlist?.name ?? ""); setEditingName(false); return; }
    saveField("name", val);
    setEditingName(false);
    toast.success("Nome atualizado.");
  }

  function moveSong(index: number, direction: -1 | 1) {
    if (!setlist) return;
    const ids = [...setlist.songIds];
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    saveField("songIds", ids);
  }

  function removeSong(songId: string) {
    if (!setlist) return;
    saveField("songIds", setlist.songIds.filter(id => id !== songId));
    toast.success("Música removida da setlist.");
  }

  function addSong(songId: string) {
    if (!setlist || setlist.songIds.includes(songId)) return;
    saveField("songIds", [...setlist.songIds, songId]);
    setSearch("");
    toast.success("Música adicionada.");
  }

  function handleDelete() {
    deleteSetlist(id);
    toast.success("Setlist excluída.");
    navigate({ to: "/setlists" });
  }

  if (!setlist) return null;

  const setlistSongs = setlist.songIds
    .map(sid => songs.find(s => s.id === sid))
    .filter((s): s is Song => !!s);

  const availableSongs = songs.filter(
    s => !setlist.songIds.includes(s.id) &&
      (s.title.toLowerCase().includes(search.toLowerCase()) ||
       s.artist.toLowerCase().includes(search.toLowerCase()))
  );

  function formatDate(dateStr: string) {
    if (!dateStr) return "";
    try {
      return new Date(dateStr + "T00:00:00").toLocaleDateString("pt-BR", {
        day: "2-digit", month: "long", year: "numeric",
      });
    } catch { return dateStr; }
  }

  return (
    <AppShell title={`Setlist • ${setlist.name}`}>
      <div className="p-6 md:p-8 max-w-[1000px] mx-auto space-y-6">

        {/* Back */}
        <Link
          to="/setlists"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition"
        >
          <ChevronLeft className="size-3.5" /> Todas as setlists
        </Link>

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  ref={nameInputRef}
                  value={nameValue}
                  onChange={e => setNameValue(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") saveName(); if (e.key === "Escape") { setEditingName(false); setNameValue(setlist.name); } }}
                  autoFocus
                  className="text-2xl font-bold bg-transparent border-b-2 border-brand-cyan/50 focus:outline-none flex-1"
                />
                <button onClick={saveName} className="p-1 rounded hover:bg-surface-2 text-brand-cyan transition">
                  <Check className="size-4" />
                </button>
                <button onClick={() => { setEditingName(false); setNameValue(setlist.name); }} className="p-1 rounded hover:bg-surface-2 text-muted-foreground transition">
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 group/name">
                <h1 className="text-2xl font-bold tracking-tight">{setlist.name}</h1>
                <button
                  onClick={() => setEditingName(true)}
                  className="opacity-0 group-hover/name:opacity-100 p-1 rounded hover:bg-surface-2 text-muted-foreground transition"
                >
                  <Edit2 className="size-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
              {setlist.date && (
                <span className="flex items-center gap-1">
                  <Calendar className="size-3" /> {formatDate(setlist.date)}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Music2 className="size-3" /> {setlistSongs.length} {setlistSongs.length === 1 ? "música" : "músicas"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {setlistSongs.length > 0 && (
              <Link
                to="/stage/$songId"
                params={{ songId: setlistSongs[0].id }}
                search={{ sl: id, si: 0 }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-brand text-white text-xs font-bold glow-brand hover:translate-y-[-1px] transition-transform"
              >
                <Maximize2 className="size-3.5" /> Modo Palco
              </Link>
            )}
            <button
              onClick={() => setDeleteOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-xs text-muted-foreground hover:border-red-500/30 hover:text-red-400 hover:bg-red-500/5 transition"
            >
              <Trash2 className="size-3.5" /> Excluir
            </button>
          </div>
        </div>

        {/* Description editable */}
        {setlist.description !== undefined && (
          <textarea
            defaultValue={setlist.description}
            onBlur={e => { if (e.target.value !== setlist.description) saveField("description", e.target.value); }}
            placeholder="Adicione uma descrição…"
            rows={2}
            className="w-full bg-transparent border-0 border-b border-border/50 focus:outline-none text-sm text-muted-foreground placeholder:text-muted-foreground/30 resize-none py-1 leading-relaxed focus:border-brand-cyan/30 transition-colors"
          />
        )}

        {/* Notes */}
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-2">
            Observações do time
          </div>
          <textarea
            defaultValue={setlist.notes}
            onBlur={e => { if (e.target.value !== setlist.notes) saveField("notes", e.target.value); }}
            placeholder="Tom geral, BPM, instruções para o time, direções especiais…"
            rows={3}
            className="w-full p-3 rounded-lg bg-surface-1 border border-border text-sm text-muted-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 resize-none"
          />
        </div>

        {/* Songs list */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
              Repertório ({setlistSongs.length})
            </div>
            <button
              onClick={() => setAddOpen(a => !a)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface-1 border border-border hover:bg-surface-2 hover:border-brand-cyan/30 transition"
            >
              <Plus className="size-3.5" /> Adicionar música
            </button>
          </div>

          {/* Add song search */}
          <AnimatePresence>
            {addOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-3"
              >
                <div className="p-3 rounded-xl border border-border bg-surface-1/50">
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Buscar músicas para adicionar…"
                    autoFocus
                    className="w-full bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground/40 mb-2"
                  />
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {availableSongs.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-2">
                        {songs.length === setlist.songIds.length ? "Todas as músicas já estão na setlist." : "Nenhuma música encontrada."}
                      </p>
                    ) : (
                      availableSongs.map(s => (
                        <button
                          key={s.id}
                          onClick={() => addSong(s.id)}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surface-2 text-left transition group"
                        >
                          <div className="size-7 rounded bg-brand-royal/20 grid place-items-center shrink-0">
                            <Music2 className="size-3.5 text-brand-cyan" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{s.title}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{s.artist}</div>
                          </div>
                          <div className="text-[10px] font-mono text-muted-foreground shrink-0">{s.key} · {s.bpm}</div>
                          <Plus className="size-3.5 text-brand-cyan opacity-0 group-hover:opacity-100 shrink-0 transition" />
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {setlistSongs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface-1/10 p-8 text-center">
              <ListMusic className="size-8 text-muted-foreground/20 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Nenhuma música adicionada.</p>
              <p className="text-xs text-muted-foreground mt-1">Clique em "Adicionar música" para montar o repertório.</p>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-surface-1/20 overflow-hidden">
              {setlistSongs.map((song, idx) => (
                <motion.div
                  key={song.id}
                  layout
                  className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0 hover:bg-surface-1/50 transition group"
                >
                  {/* Order number */}
                  <span className="text-[10px] font-mono text-muted-foreground/50 w-5 text-center shrink-0">
                    {idx + 1}
                  </span>

                  {/* Song icon */}
                  <div className="size-9 rounded-md bg-brand-royal/20 ring-1 ring-brand-royal/30 grid place-items-center shrink-0">
                    <Music2 className="size-3.5 text-brand-cyan" />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{song.title}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{song.artist}</div>
                  </div>

                  {/* Meta */}
                  <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono text-muted-foreground shrink-0">
                    <span className="px-1.5 py-0.5 rounded bg-surface-2 border border-border">{song.key}</span>
                    <span>{song.bpm} BPM</span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                    <button
                      onClick={() => moveSong(idx, -1)}
                      disabled={idx === 0}
                      className="size-7 grid place-items-center rounded hover:bg-surface-2 text-muted-foreground hover:text-foreground disabled:opacity-20 transition"
                    >
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button
                      onClick={() => moveSong(idx, 1)}
                      disabled={idx === setlistSongs.length - 1}
                      className="size-7 grid place-items-center rounded hover:bg-surface-2 text-muted-foreground hover:text-foreground disabled:opacity-20 transition"
                    >
                      <ArrowDown className="size-3.5" />
                    </button>
                    <Link
                      to="/stage/$songId"
                      params={{ songId: song.id }}
                      search={{ sl: id, si: idx }}
                      className="size-7 grid place-items-center rounded hover:bg-surface-2 text-muted-foreground hover:text-brand-cyan transition"
                      title="Abrir no modo palco (setlist)"
                    >
                      <Maximize2 className="size-3.5" />
                    </Link>
                    <Link
                      to="/editor/$songId"
                      params={{ songId: song.id }}
                      className="size-7 grid place-items-center rounded hover:bg-surface-2 text-muted-foreground hover:text-foreground transition"
                      title="Abrir no editor"
                    >
                      <Edit2 className="size-3.5" />
                    </Link>
                    <button
                      onClick={() => removeSong(song.id)}
                      className="size-7 grid place-items-center rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition"
                      title="Remover da setlist"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delete setlist confirm */}
      <AnimatePresence>
        {deleteOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setDeleteOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-background border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-bold mb-1">Excluir setlist?</h3>
              <p className="text-sm text-muted-foreground mb-5">
                <strong>"{setlist.name}"</strong> será removida permanentemente. As músicas não serão afetadas.
              </p>
              <div className="flex gap-2">
                <button onClick={() => setDeleteOpen(false)} className="flex-1 py-2 rounded-lg border border-border text-sm hover:bg-surface-1 transition">
                  Cancelar
                </button>
                <button
                  onClick={handleDelete}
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
