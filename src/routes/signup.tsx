import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AuthShell, AuthInput, AuthButton } from "@/components/auth/AuthShell";
import { useAuth } from "@/lib/auth-context";
import { useState } from "react";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Criar conta — Setmap Band" }] }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [name, setName] = useState("");
  const [bandName, setBandName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name || !email || !password) { setError("Preencha todos os campos obrigatórios."); return; }
    setError("");
    setLoading(true);
    try {
      await signup(name, email, password, bandName || "Minha Banda");
      navigate({ to: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar conta.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Comece a mapear sua banda"
      subtitle="Documente arranjos em minutos. É grátis para começar."
      footer={<>Já tem conta? <Link to="/login" className="text-brand-cyan hover:underline">Entrar</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthInput
          label="Nome *" placeholder="Lucas Andrade" name="name"
          value={name} onChange={e => setName(e.target.value)}
        />
        <AuthInput
          label="Banda / Ministério" placeholder="Ministério Resgate" name="bandName"
          value={bandName} onChange={e => setBandName(e.target.value)}
        />
        <AuthInput
          label="Email *" type="email" placeholder="lucas@setmap.band" name="email"
          value={email} onChange={e => setEmail(e.target.value)}
        />
        <AuthInput
          label="Senha *" type="password" placeholder="mínimo 6 caracteres" name="password"
          value={password} onChange={e => setPassword(e.target.value)}
        />
        {error && (
          <div className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        <AuthButton disabled={loading}>{loading ? "Criando conta…" : "Criar conta grátis"}</AuthButton>
        <p className="text-[10px] text-muted-foreground text-center">
          Ao criar conta você concorda com nossos termos.
        </p>
      </form>
    </AuthShell>
  );
}
