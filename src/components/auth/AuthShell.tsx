import { Link } from "@tanstack/react-router";
import { LogoMark } from "@/components/brand/Logo";
import { motion } from "framer-motion";
import type { ReactNode, ChangeEvent } from "react";

export function AuthShell({ title, subtitle, children, footer }: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-background">
      {/* Left form */}
      <div className="flex-1 flex flex-col px-8 py-10">
        <Link to="/" className="flex items-center gap-2.5 w-fit">
          <LogoMark className="size-8" />
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight">SETMAP</div>
            <div className="text-[9px] text-muted-foreground tracking-[0.25em]">BAND</div>
          </div>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full"
        >
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>
          <div className="mt-8 space-y-4">{children}</div>
          <div className="mt-6 text-xs text-muted-foreground text-center">{footer}</div>
        </motion.div>
      </div>

      {/* Right preview */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden border-l border-border bg-surface-1/30">
        <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
          <div className="w-[700px] h-[500px] bg-brand-royal/30 rounded-full animate-glow-pulse" />
        </div>
        <div className="relative m-auto max-w-md text-center px-12">
          <div className="text-[10px] uppercase tracking-[0.3em] text-brand-cyan font-semibold mb-4">SETMAP BAND</div>
          <h2 className="text-4xl font-bold tracking-tight leading-tight">
            Ensaiou assim. <span className="text-gradient-brand">Execute igual.</span>
          </h2>
          <p className="mt-6 text-sm text-muted-foreground leading-relaxed">
            O mapa técnico que transforma decisões de ensaio em execução consistente. Documente dinâmicas, tons e transições.
          </p>
          <div className="mt-12 mx-auto rounded-xl bg-background/80 backdrop-blur border border-border p-4 ring-1 ring-white/5 shadow-2xl">
            <div className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground mb-2 text-left">timeline / oceanos</div>
            <div className="flex gap-1">
              <div className="h-12 w-10 rounded bg-dyn-quiet/20 border-l-2 border-dyn-quiet" />
              <div className="h-12 w-16 rounded bg-dyn-soft/20 border-l-2 border-dyn-soft" />
              <div className="h-12 w-12 rounded bg-dyn-mid/20 border-l-2 border-dyn-mid" />
              <div className="h-12 w-20 rounded bg-dyn-peak/20 border-l-2 border-dyn-peak ring-1 ring-brand-cyan/40" />
              <div className="h-12 w-14 rounded bg-dyn-soft/20 border-l-2 border-dyn-soft" />
              <div className="h-12 w-20 rounded bg-dyn-peak/20 border-l-2 border-dyn-peak" />
              <div className="h-12 w-16 rounded bg-dyn-strong/20 border-l-2 border-dyn-strong" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthInput({
  label, type = "text", placeholder, name, value, onChange,
}: {
  label: string;
  type?: string;
  placeholder?: string;
  name?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="mt-1.5 w-full bg-surface-1 border border-border rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-cyan/40 focus:border-brand-cyan/40 placeholder:text-muted-foreground/60"
      />
    </label>
  );
}

export function AuthButton({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="w-full px-4 py-2.5 rounded-lg bg-gradient-brand text-white text-sm font-semibold glow-brand hover:translate-y-[-1px] transition-transform disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0"
    >
      {children}
    </button>
  );
}
