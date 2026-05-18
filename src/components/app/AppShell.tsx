import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LogoMark } from "@/components/brand/Logo";
import { LayoutGrid, Camera, History, Search, Plus, Bell, LogOut, ListMusic } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/lib/auth-context";
import { createSong } from "@/lib/db";
import { toast } from "sonner";
import { useEffect, useState, type ReactNode } from "react";

const sidebarNav = [
  { to: "/dashboard" as const, label: "Dashboard", icon: LayoutGrid },
  { to: "/setlists" as const, label: "Setlists", icon: ListMusic },
  { to: "/snapshots" as const, label: "Snapshots", icon: Camera },
  { to: "/history" as const, label: "Histórico", icon: History },
];

export function AppShell({ children, title }: { children: ReactNode; title?: string }) {
  const pathname = useRouterState({ select: s => s.location.pathname });
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();

  // Auth guard
  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [user, loading, navigate]);

  // New song dialog
  const [newSongOpen, setNewSongOpen] = useState(false);
  const [ns, setNs] = useState({ title: "", artist: "", key: "C", bpm: "70", duration: "" });
  const [nsError, setNsError] = useState("");

  function handleCreateSong(e: React.FormEvent) {
    e.preventDefault();
    if (!ns.title.trim()) { setNsError("Informe o título."); return; }
    const bpm = parseInt(ns.bpm) || 70;
    const song = createSong({
      title: ns.title.trim(),
      artist: ns.artist.trim() || "Artista",
      key: ns.key,
      bpm,
      duration: ns.duration.trim() || "—",
    });
    setNewSongOpen(false);
    setNs({ title: "", artist: "", key: "C", bpm: "70", duration: "" });
    setNsError("");
    toast.success(`"${song.title}" criada com sucesso.`);
    navigate({ to: "/editor/$songId", params: { songId: song.id } });
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="size-6 rounded-full border-2 border-brand-cyan/30 border-t-brand-cyan animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-border bg-sidebar/60 backdrop-blur-md hidden md:flex flex-col">
        <div className="h-16 px-4 flex items-center gap-2 border-b border-border">
          <LogoMark className="size-8" />
          <div className="leading-tight">
            <div className="text-[13px] font-bold tracking-tight">SETMAP</div>
            <div className="text-[10px] text-muted-foreground tracking-widest">BAND</div>
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground px-3 py-2 font-semibold">Workspace</div>
          {sidebarNav.map((item) => {
            const active = pathname === item.to || (item.to !== "/dashboard" && pathname.startsWith(item.to));
            const Icon = item.icon;
            return (
              <Link
                key={item.to + item.label}
                to={item.to}
                className={`group relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${
                  active ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-surface-1/50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r bg-gradient-brand"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon className="size-4" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}

          <div className="text-[10px] uppercase tracking-widest text-muted-foreground px-3 py-2 mt-6 font-semibold">Banda</div>
          <div className="px-3 space-y-1.5">
            <BandPill name={user.bandName} active />
          </div>
        </nav>

        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-surface-1/50 transition-colors group">
            <div className="size-8 rounded-full bg-gradient-brand grid place-items-center text-xs font-bold text-white shrink-0">
              {user.name[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold truncate">{user.name}</div>
              <div className="text-[10px] text-muted-foreground truncate">{user.role}</div>
            </div>
            <button
              onClick={logout}
              title="Sair"
              className="opacity-0 group-hover:opacity-100 transition"
            >
              <LogOut className="size-3.5 text-muted-foreground hover:text-foreground" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-background/70 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4 min-w-0">
            <h1 className="text-sm font-semibold tracking-tight truncate">{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block">
              <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                placeholder="Buscar música, snapshot…"
                className="bg-surface-1 border border-border rounded-lg pl-9 pr-3 py-2 text-xs w-72 focus:outline-none focus:ring-1 focus:ring-brand-cyan/40 placeholder:text-muted-foreground"
              />
              <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground border border-border px-1.5 py-0.5 rounded">⌘K</kbd>
            </div>
            <button className="size-9 grid place-items-center rounded-lg border border-border hover:bg-surface-1 transition">
              <Bell className="size-4 text-muted-foreground" />
            </button>
            <button
              onClick={() => setNewSongOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-gradient-brand text-white text-xs font-semibold glow-brand hover:translate-y-[-1px] transition-transform"
            >
              <Plus className="size-3.5" /> Nova Música
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Nova Música dialog */}
      <AnimatePresence>
        {newSongOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={e => { if (e.target === e.currentTarget) setNewSongOpen(false); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-background border border-border rounded-2xl p-6 shadow-2xl"
            >
              <h2 className="text-lg font-bold mb-1">Nova Música</h2>
              <p className="text-xs text-muted-foreground mb-5">Crie um novo arranjo para editar no editor.</p>
              <form onSubmit={handleCreateSong} className="space-y-3">
                <Field label="Título *">
                  <input
                    value={ns.title} onChange={e => setNs(p => ({ ...p, title: e.target.value }))}
                    placeholder="Ex: Oceanos" autoFocus
                    className="input-style"
                  />
                </Field>
                <Field label="Artista">
                  <input
                    value={ns.artist} onChange={e => setNs(p => ({ ...p, artist: e.target.value }))}
                    placeholder="Ex: Hillsong"
                    className="input-style"
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Tom">
                    <select
                      value={ns.key} onChange={e => setNs(p => ({ ...p, key: e.target.value }))}
                      className="input-style"
                    >
                      {["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"].map(k => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="BPM">
                    <input
                      type="number" min="40" max="300"
                      value={ns.bpm} onChange={e => setNs(p => ({ ...p, bpm: e.target.value }))}
                      className="input-style"
                    />
                  </Field>
                </div>
                <Field label="Duração">
                  <input
                    value={ns.duration} onChange={e => setNs(p => ({ ...p, duration: e.target.value }))}
                    placeholder="Ex: 5:30"
                    className="input-style"
                  />
                </Field>
                {nsError && <p className="text-xs text-red-400">{nsError}</p>}
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setNewSongOpen(false)}
                    className="flex-1 py-2.5 rounded-lg border border-border text-sm hover:bg-surface-1 transition">
                    Cancelar
                  </button>
                  <button type="submit"
                    className="flex-1 py-2.5 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand">
                    Criar e Abrir Editor
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="mt-1 [&_.input-style]:w-full [&_.input-style]:bg-surface-1 [&_.input-style]:border [&_.input-style]:border-border [&_.input-style]:rounded-lg [&_.input-style]:px-3 [&_.input-style]:py-2 [&_.input-style]:text-sm [&_.input-style]:focus:outline-none [&_.input-style]:focus:ring-1 [&_.input-style]:focus:ring-brand-cyan/40 [&_.input-style]:text-foreground [&_.input-style]:bg-surface-1">
        {children}
      </div>
    </label>
  );
}

function BandPill({ name, active }: { name: string; active?: boolean }) {
  return (
    <div className={`flex items-center gap-2 text-xs ${active ? "text-foreground" : "text-muted-foreground"}`}>
      <span className={`size-1.5 rounded-full ${active ? "bg-brand-cyan" : "bg-muted-foreground/40"}`} />
      <span className="truncate">{name}</span>
    </div>
  );
}
