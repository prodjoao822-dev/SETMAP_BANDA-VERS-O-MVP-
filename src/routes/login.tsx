import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AuthShell, AuthInput, AuthButton } from "@/components/auth/AuthShell";
import { useAuth } from "@/lib/auth-context";
import { useState } from "react";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Entrar — Setmap Band" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email || !password) { setError("Preencha todos os campos."); return; }
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate({ to: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Entrar na sua banda"
      subtitle="Continue de onde parou no último ensaio."
      footer={<>Ainda não tem conta? <Link to="/signup" className="text-brand-cyan hover:underline">Criar conta</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthInput
          label="Email" type="email" placeholder="lucas@setmap.band" name="email"
          value={email} onChange={e => setEmail(e.target.value)}
        />
        <AuthInput
          label="Senha" type="password" placeholder="••••••••" name="password"
          value={password} onChange={e => setPassword(e.target.value)}
        />
        {error && (
          <div className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-muted-foreground">
            <input type="checkbox" className="size-3.5 rounded border-border bg-surface-1" /> Lembrar de mim
          </label>
          <button type="button" className="text-brand-cyan hover:underline">Esqueci minha senha</button>
        </div>
        <AuthButton disabled={loading}>{loading ? "Entrando…" : "Entrar"}</AuthButton>
        <div className="relative my-2">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
          <div className="relative flex justify-center">
            <span className="bg-background px-3 text-[10px] uppercase tracking-widest text-muted-foreground">demo rápido</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setEmail("demo@setmap.band"); setPassword("demo123"); }}
          className="w-full px-4 py-2.5 rounded-lg border border-border bg-surface-1 hover:bg-surface-2 text-sm font-medium transition"
        >
          Preencher com conta demo
        </button>
      </form>
    </AuthShell>
  );
}
