"use client";

import { useState } from "react";
import { Button, Input } from "@/components/ui";

const messages: Record<string, string> = {
  wrong_password: "A senha atual esta incorreta.",
  invalid_input: "A nova senha deve ter ao menos 4 caracteres e ser diferente da atual.",
  password_mismatch: "As senhas nao conferem.",
  blocked: "Esta conta esta bloqueada.",
  unauthenticated: "Sessao expirada. Entre novamente.",
  forbidden_origin: "Requisicao invalida.",
  service_unavailable: "Servico indisponivel. Tente novamente em instantes.",
};

export function ChangePasswordForm() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setDone(false);

    const form = new FormData(formEl);
    const current = String(form.get("current") ?? "");
    const next = String(form.get("next") ?? "");
    if (next !== String(form.get("confirm") ?? "")) {
      setError("password_mismatch");
      return;
    }

    setSubmitting(true);
    const response = await fetch("/api/account/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ current_password: current, new_password: next }),
    }).catch(() => null);
    setSubmitting(false);

    if (!response?.ok) {
      const payload = (await response?.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error ?? "service_unavailable");
      return;
    }

    formEl.reset();
    setDone(true);
  }

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Input ornate label="Senha atual" name="current" type="password" autoComplete="current-password" required />
      <Input ornate label="Nova senha" name="next" type="password" autoComplete="new-password" required minLength={4} />
      <Input ornate label="Confirmar nova senha" name="confirm" type="password" autoComplete="new-password" required minLength={4} />

      {error ? (
        <div role="alert" className="wyd-alert">
          {messages[error] ?? messages.service_unavailable}
        </div>
      ) : null}
      {done ? <div role="status">Senha alterada com sucesso.</div> : null}

      <Button type="submit" variant="cta" size="lg" block disabled={submitting}>
        {submitting ? "Aguarde..." : "Alterar senha"}
      </Button>
    </form>
  );
}
