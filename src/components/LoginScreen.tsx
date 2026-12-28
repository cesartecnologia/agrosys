"use client";

import { ArrowUpRight, Fuel, Leaf, LogIn, Sprout, Tractor } from "lucide-react";
import { FormEvent, useState } from "react";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import { AppearanceControls } from "@/components/AppearanceControls";

function friendlyLoginError(message: string) {
  if (message.includes("auth/invalid-credential") || message.includes("auth/wrong-password")) return "E-mail ou senha incorretos.";
  if (message.includes("auth/user-not-found")) return "Usuário não encontrado.";
  if (message.includes("auth/too-many-requests")) return "Muitas tentativas. Aguarde alguns minutos.";
  if (message.includes("auth/network-request-failed")) return "Falha de conexão. Tente novamente.";
  return "Não foi possível entrar. Confira os dados e tente novamente.";
}

export function LoginScreen() {
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      await login(email, password);
    } catch (error) {
      setMessage(error instanceof Error ? friendlyLoginError(error.message) : "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    if (!email) {
      setMessage("Informe o e-mail para redefinir a senha.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await resetPassword(email);
      setMessage("E-mail de redefinição enviado.");
    } catch (error) {
      setMessage(error instanceof Error ? friendlyLoginError(error.message) : "Não foi possível redefinir a senha.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <aside className="login-cover">
        <div className="login-wordmark"><Leaf size={27} /><span>AgroSys</span></div>
        <div className="login-cover-content"><span className="login-kicker">DA FAZENDA PARA O SEU DIA A DIA</span><h2>Mais controle.<br />Mais tempo para<br /><em>cultivar resultados.</em></h2><p>Frota, produção e financeiro em um só lugar. Uma visão clara de cada parte da sua operação.</p><div className="login-feature-list"><span><Tractor size={19} />Sua frota organizada</span><span><Sprout size={19} />Produção acompanhada</span><span><Fuel size={19} />Combustível sob controle</span></div></div>
        <span className="login-cover-footer">Gestão que acompanha o campo.<ArrowUpRight size={19} /></span>
      </aside>
      <div className="login-access">
      <div className="login-appearance"><AppearanceControls privacy={false} /></div>
      <section className="login-panel">
        <div className="brand-mark">
          <Leaf size={28} />
        </div>
        <span className="eyebrow">BEM-VINDO AO AGROSYS</span>
        <h1>Vamos começar?</h1>
        <p>Acesse sua conta para acompanhar a fazenda.</p>

        {!isFirebaseConfigured && (
          <div className="alert">
            O acesso está temporariamente indisponível. Entre em contato com o responsável.
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <label>
            E-mail
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="username" placeholder="voce@empresa.com.br" required />
          </label>
          <label>
            Senha
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="current-password" placeholder="Digite sua senha" required />
          </label>
          {message && <span className="form-message">{message}</span>}
          <button type="submit" disabled={busy || !isFirebaseConfigured}>
            <LogIn size={18} />
            Entrar
          </button>
          <button type="button" className="ghost-button" onClick={handleReset} disabled={busy || !isFirebaseConfigured}>
            Redefinir senha
          </button>
        </form>
      </section>
      <span className="login-access-footer">AgroSys · Gestão agrícola integrada</span>
      </div>
    </main>
  );
}
