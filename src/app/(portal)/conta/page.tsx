import { ChangePasswordForm } from "./_components/ChangePasswordForm";

export default function ContaPage() {
  return (
    <div className="wyd-screen wyd-container">
      <section className="wyd-frame wyd-frame--lg" style={{ maxWidth: 520, marginInline: "auto" }}>
        <div className="wyd-eyebrow">Minha conta</div>
        <h1 className="wyd-hero__title" style={{ fontSize: 32 }}>
          Trocar senha
        </h1>
        <p style={{ marginBottom: 20 }}>A nova senha vale também para entrar no jogo.</p>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
