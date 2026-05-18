import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { getActivity } from "@/lib/storage";
import type { ActivityEntry } from "@/lib/storage";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Activity } from "lucide-react";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Histórico — Setmap Band" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    setEntries(getActivity());
    function refresh() { setEntries(getActivity()); }
    window.addEventListener("setmap:activity", refresh);
    return () => window.removeEventListener("setmap:activity", refresh);
  }, []);

  return (
    <AppShell title="Histórico">
      <div className="p-6 md:p-8 max-w-[800px] mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="size-10 rounded-xl bg-brand-royal/20 ring-1 ring-brand-royal/30 grid place-items-center">
            <Activity className="size-5 text-brand-cyan" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Histórico de atividade</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {entries.length} registro{entries.length !== 1 ? "s" : ""} de atividade
            </p>
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground">
            <Activity className="size-10 mb-3 opacity-30" />
            <p className="text-sm">Nenhuma atividade registrada ainda.</p>
            <p className="text-xs mt-1">As ações da banda aparecerão aqui.</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {entries.map((a, i) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
                className="flex items-start gap-4 p-4 rounded-xl border border-border bg-surface-1/20 hover:bg-surface-1/40 transition group"
              >
                <div className="size-8 rounded-full bg-gradient-brand grid place-items-center text-[11px] font-bold text-white shrink-0">
                  {a.who[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm leading-relaxed">
                    <span className="font-semibold">{a.who}</span>{" "}
                    <span className="text-muted-foreground">{a.what}</span>{" "}
                    <span className="font-medium text-brand-cyan">{a.target}</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5 font-mono">{a.when}</div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
