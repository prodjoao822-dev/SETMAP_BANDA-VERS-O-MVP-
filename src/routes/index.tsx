import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { LogoMark } from "@/components/brand/Logo";
import { ArrowRight, Music2, Camera, Maximize2, GitBranch, Headphones, Layers } from "lucide-react";
import { songs, dynamicMeta } from "@/lib/mock-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SETMAP BAND — Ensaiou assim. Execute igual." },
      { name: "description", content: "O mapa técnico que transforma decisões de ensaio em execução consistente. Para bandas e ministérios de louvor." },
      { property: "og:title", content: "SETMAP BAND" },
      { property: "og:description", content: "Documente arranjos musicais com timeline visual, snapshots e modo palco." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const oceanos = songs[0];

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark className="size-8" />
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight">SETMAP</div>
              <div className="text-[9px] text-muted-foreground tracking-[0.25em]">BAND</div>
            </div>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition">Recursos</a>
            <a href="#how" className="hover:text-foreground transition">Como funciona</a>
            <a href="#compare" className="hover:text-foreground transition">Comparação</a>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground px-3 py-2 transition">Entrar</Link>
            <Link
              to="/signup"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-brand text-white text-sm font-semibold glow-brand hover:translate-y-[-1px] transition-transform"
            >
              Começar grátis <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-24 pb-16 px-6">
        <div className="absolute inset-x-0 top-20 h-[480px] flex justify-center pointer-events-none">
          <div className="w-[800px] h-[400px] bg-brand-royal/30 rounded-full animate-glow-pulse" />
        </div>

        <div className="relative max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-1 border border-border mb-6"
          >
            <span className="size-1.5 rounded-full bg-brand-cyan animate-pulse" />
            <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground">Nova versão • Modo Palco 2.0</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05 }}
            className="text-5xl md:text-7xl font-bold tracking-tight text-balance leading-[1.02]"
          >
            Ensaiou assim.<br />
            <span className="text-gradient-brand">Execute igual.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15 }}
            className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto text-pretty"
          >
            O mapa técnico que transforma decisões de ensaio em execução consistente. Documente dinâmicas, tons, cortes e transições em uma timeline visual feita para músicos.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.25 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <Link to="/signup" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-brand text-white text-sm font-semibold glow-brand hover:translate-y-[-1px] transition-transform">
              Criar primeiro mapa <ArrowRight className="size-4" />
            </Link>
            <Link to="/dashboard" className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-border text-sm font-semibold hover:bg-surface-1 transition">
              Ver demo ao vivo
            </Link>
          </motion.div>
        </div>

        {/* Editor Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.35 }}
          className="relative max-w-6xl mx-auto mt-20"
        >
          <div className="rounded-2xl bg-surface-1 ring-1 ring-white/10 shadow-2xl p-1.5">
            <div className="bg-background rounded-xl overflow-hidden border border-border">
              {/* Editor topbar */}
              <div className="h-11 border-b border-border flex items-center justify-between px-4 bg-surface-1/40">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <span className="size-2.5 rounded-full bg-red-500/30" />
                    <span className="size-2.5 rounded-full bg-amber-500/30" />
                    <span className="size-2.5 rounded-full bg-emerald-500/30" />
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">arranjo / oceanos</span>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-mono">
                  <span className="px-1.5 py-0.5 rounded bg-surface-2 text-muted-foreground">B Maj</span>
                  <span className="px-1.5 py-0.5 rounded bg-surface-2 text-muted-foreground">72 BPM</span>
                  <span className="px-1.5 py-0.5 rounded bg-brand-royal/20 text-brand-cyan ring-1 ring-brand-cyan/30">MODO PALCO</span>
                </div>
              </div>

              {/* Timeline blocks */}
              <div className="p-6">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-3 font-semibold">Timeline Musical</div>
                <div className="relative h-44 timeline-track rounded-lg ring-1 ring-white/5 flex items-stretch gap-1.5 p-2 overflow-hidden">
                  {oceanos.blocks.slice(0, 7).map((b, i) => {
                    const meta = dynamicMeta[b.dynamic];
                    const widths = [120, 200, 140, 240, 200, 240, 280];
                    return (
                      <motion.div
                        key={b.id}
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 + i * 0.06 }}
                        style={{ width: widths[i], borderLeftColor: meta.color }}
                        className={`relative rounded-md ${meta.bg} border-l-4 p-3 flex flex-col justify-between hover:ring-1 ring-white/20 transition`}
                      >
                        <div>
                          <div className={`text-[9px] font-mono ${meta.text}`}>{String(i + 1).padStart(2, "0")}</div>
                          <div className="text-[11px] font-bold tracking-tight mt-0.5">{b.label || b.type}</div>
                        </div>
                        <div className="flex justify-between items-end text-[9px] font-mono text-muted-foreground uppercase">
                          <span>{b.bars}b</span>
                          <span>{meta.label}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Lyrics + Stage preview */}
                <div className="grid md:grid-cols-3 gap-4 mt-5">
                  <div className="md:col-span-2 bg-surface-1/40 border border-border rounded-lg p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="size-1.5 rounded-full bg-dyn-peak animate-pulse" />
                      <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground">Sync • Refrão</span>
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">Espírito Deus, sobre as águas guie-me</p>
                    <p className="text-sm text-muted-foreground leading-relaxed mt-1">Aonde minha fé esteja sem fronteiras</p>
                    <div className="mt-4 inline-flex items-center gap-2 px-2.5 py-1 bg-surface-2 rounded text-[10px] text-muted-foreground border-l-2 border-brand-cyan">
                      <Headphones className="size-3" /> GTR1: Reverb shimmer ON • Snare cross-stick
                    </div>
                  </div>
                  <div className="bg-black ring-1 ring-brand-cyan/30 rounded-lg p-5 flex flex-col justify-center text-center">
                    <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-brand-cyan mb-1">Atual</div>
                    <div className="text-2xl font-bold tracking-tight">REFRÃO</div>
                    <div className="text-[10px] font-mono text-muted-foreground mt-1">próximo: VERSO 2</div>
                    <div className="flex justify-center gap-6 mt-3 pt-3 border-t border-white/10">
                      <div><div className="text-[9px] text-muted-foreground">BPM</div><div className="text-base font-mono text-brand-cyan">72</div></div>
                      <div><div className="text-[9px] text-muted-foreground">TOM</div><div className="text-base font-mono text-brand-cyan">B</div></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Benefits */}
      <section id="features" className="py-28 px-6 border-t border-border">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-16">
            <div className="text-[10px] uppercase tracking-widest text-brand-cyan font-semibold mb-3">RECURSOS</div>
            <h2 className="text-4xl font-bold tracking-tight">Documente a performance, não apenas a música.</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Layers, title: "Timeline em blocos", desc: "Estruture a música em INTRO, VERSE, REFRÃO, PONTE. Cada bloco carrega tom, BPM, dinâmica e notas técnicas." },
              { icon: Music2, title: "Letra sincronizada", desc: "Letras alinhadas com cada seção. O músico lê o que importa no momento exato da execução." },
              { icon: Camera, title: "Snapshots versionados", desc: "Salvou um arranjo no ensaio? Versione com 1 clique. Volte para qualquer estado anterior." },
              { icon: Maximize2, title: "Modo Palco fullscreen", desc: "Interface gigante de alta legibilidade. Bloco atual, próximo, BPM e tom — sem ruído visual." },
              { icon: GitBranch, title: "Cortes e modulações", desc: "Marque reprises, medleys, modulações e dinâmicas. Toda a banda lê a mesma execução." },
              { icon: Headphones, title: "Playback e clique", desc: "Configure por bloco onde entra o playback, onde corta, e onde o clique acompanha." },
            ].map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="p-6 rounded-2xl bg-surface-1/40 border border-border hover:border-brand-cyan/30 hover:bg-surface-1 transition group"
              >
                <div className="size-10 rounded-lg bg-brand-royal/15 ring-1 ring-brand-royal/30 grid place-items-center mb-4">
                  <f.icon className="size-4 text-brand-cyan" />
                </div>
                <h3 className="text-base font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Compare */}
      <section id="compare" className="py-28 px-6 border-t border-border bg-surface-1/20">
        <div className="max-w-5xl mx-auto">
          <div className="text-[10px] uppercase tracking-widest text-brand-cyan font-semibold mb-3">ANTES / DEPOIS</div>
          <h2 className="text-4xl font-bold tracking-tight mb-12">Pare de improvisar a comunicação técnica.</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-border bg-background">
              <div className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-4">Sem Setmap</div>
              <ul className="space-y-3 text-sm">
                {["Decisões espalhadas em áudios de WhatsApp", "Anotações em papel que somem", "“Lembra como ensaiamos terça?”", "Cada músico toca uma versão", "Ninguém sabe onde corta"].map(t => (
                  <li key={t} className="flex gap-3 text-muted-foreground"><span className="text-destructive mt-0.5">×</span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="p-6 rounded-2xl border border-brand-cyan/30 bg-gradient-to-br from-brand-royal/10 to-transparent ring-1 ring-brand-cyan/20">
              <div className="text-xs uppercase tracking-widest text-brand-cyan font-semibold mb-4">Com Setmap</div>
              <ul className="space-y-3 text-sm">
                {["Mapa técnico único por música", "Snapshots por ensaio versionados", "Modo Palco fullscreen no celular", "Toda a banda lê a mesma timeline", "Cortes, dinâmicas e tons explícitos"].map(t => (
                  <li key={t} className="flex gap-3"><span className="text-brand-cyan mt-0.5">✓</span>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-28 px-6 border-t border-border">
        <div className="max-w-5xl mx-auto">
          <div className="text-[10px] uppercase tracking-widest text-brand-cyan font-semibold mb-3">FLUXO</div>
          <h2 className="text-4xl font-bold tracking-tight mb-16">Três passos do ensaio ao palco.</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { n: "01", t: "Estruture", d: "Adicione blocos de seção, defina tom, BPM, dinâmica e instrumentação por parte." },
              { n: "02", t: "Snapshot", d: "Ao final do ensaio, salve uma versão. Compartilhe com toda a banda em segundos." },
              { n: "03", t: "Execute", d: "No palco, abra o Modo Palco. Bloco atual, próximo, letra e BPM em destaque." },
            ].map((s) => (
              <div key={s.n} className="relative">
                <div className="text-6xl font-bold text-gradient-brand opacity-90 mb-4 font-mono">{s.n}</div>
                <h3 className="text-xl font-semibold mb-2">{s.t}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-32 px-6 border-t border-border relative overflow-hidden">
        <div className="absolute inset-0 flex justify-center"><div className="w-[600px] h-[300px] bg-brand-royal/20 rounded-full animate-glow-pulse" /></div>
        <div className="relative max-w-3xl mx-auto text-center">
          <h2 className="text-5xl font-bold tracking-tight mb-6">Sua banda merece executar igual.</h2>
          <p className="text-lg text-muted-foreground mb-10">Comece grátis. Documente sua primeira música em menos de 5 minutos.</p>
          <Link to="/signup" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-brand text-white text-sm font-semibold glow-brand hover:translate-y-[-1px] transition">
            Criar conta grátis <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-7" />
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight">SETMAP BAND</div>
              <div className="text-[9px] text-muted-foreground tracking-[0.25em]">PRECISION FOR LIVE MUSIC</div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">© 2026 Setmap Band. Feito para quem leva a música ao palco.</p>
          <div className="flex gap-6 text-xs text-muted-foreground">
            <a href="#" className="hover:text-foreground">Termos</a>
            <a href="#" className="hover:text-foreground">Privacidade</a>
            <a href="#" className="hover:text-foreground">Suporte</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
