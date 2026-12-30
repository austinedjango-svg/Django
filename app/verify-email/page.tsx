import Link from "next/link";
import { Heart, MailCheck } from "lucide-react";

export default function VerifyEmailPage() {
  return (
    <main className="auth-page">
      <Link href="/" className="brand auth-brand">
        <span className="brand-mark"><Heart size={18} fill="currentColor" /></span>
        <span>heartlink</span>
      </Link>
      <section className="auth-card verify-card">
        <span className="verify-icon"><MailCheck size={30} /></span>
        <span className="eyebrow">ONE QUICK CHECK</span>
        <h1>Check your inbox.</h1>
        <p className="auth-subtitle">We sent you a confirmation link. Verify your email, then log in to finish setting up your profile.</p>
        <Link href="/login" className="button button-full">Go to log in</Link>
      </section>
    </main>
  );
}
