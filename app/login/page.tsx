import Link from "next/link";
import { Heart } from "lucide-react";
import { signIn } from "@/app/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="auth-page">
      <Link href="/" className="brand auth-brand">
        <span className="brand-mark"><Heart size={18} fill="currentColor" /></span>
        <span>heartlink</span>
      </Link>
      <section className="auth-card">
        <span className="eyebrow">WELCOME BACK</span>
        <h1>Good to see you.</h1>
        <p className="auth-subtitle">Log in to pick up where your connections left off.</p>
        {error && <p className="form-alert" role="alert">That email or password didn’t work. Please try again.</p>}
        <form action={signIn} className="form-stack">
          <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="button button-full" type="submit">Log in</button>
        </form>
        <p className="auth-switch">New to Heartlink? <Link href="/signup">Create an account</Link></p>
      </section>
    </main>
  );
}
