import Link from "next/link";
import { Heart } from "lucide-react";
import { signUp } from "@/app/actions";

export default async function SignupPage({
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
        <span className="eyebrow">YOUR NEXT CHAPTER</span>
        <h1>Start with hello.</h1>
        <p className="auth-subtitle">Create an account and meet people with intention.</p>
        {error === "adult" ? (
          <p className="form-alert" role="alert">Heartlink is for adults 18 and over.</p>
        ) : error ? (
          <p className="form-alert" role="alert">Please check your details and try again. Passwords must be at least 8 characters.</p>
        ) : null}
        <form action={signUp} className="form-stack">
          <label>First name<input name="display_name" type="text" autoComplete="given-name" maxLength={50} required /></label>
          <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
          <label>Date of birth
            <input name="birth_date" type="date" autoComplete="bday" required />
            <span className="field-hint">You must be at least 18 to join.</span>
          </label>
          <button className="button button-full" type="submit">Create my account</button>
        </form>
        <p className="auth-switch">Already have an account? <Link href="/login">Log in</Link></p>
        <p className="legal-note">By joining, you agree to treat people with care and respect.</p>
      </section>
    </main>
  );
}
