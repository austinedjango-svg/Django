import Link from "next/link";
import { ArrowRight, Heart, MessageCircle, Sparkles, UsersRound } from "lucide-react";

const values = [
  {
    icon: UsersRound,
    title: "Find your kind of people",
    text: "Discover thoughtful profiles and communities built around the things you love.",
  },
  {
    icon: Heart,
    title: "A connection goes both ways",
    text: "Private chats open only when you both choose to connect.",
  },
  {
    icon: MessageCircle,
    title: "Take it at your pace",
    text: "Start with a shared interest, a good question, and a conversation that feels natural.",
  },
];

export default function Home() {
  return (
    <main className="landing">
      <header className="landing-header">
        <Link href="/" className="brand" aria-label="Heartlink home">
          <span className="brand-mark"><Heart size={18} fill="currentColor" /></span>
          <span>heartlink</span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <Link href="/login" className="text-link">Log in</Link>
          <Link href="/signup" className="button button-small">Join Heartlink</Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><Sparkles size={15} /> MEET WITH INTENTION</span>
          <h1>Good chemistry<br />starts with <em>being you.</em></h1>
          <p className="hero-description">
            A more thoughtful way to meet people. Find your kind of people through shared
            interests, then let a mutual connection open the conversation.
          </p>
          <div className="hero-actions">
            <Link href="/signup" className="button">Create your profile <ArrowRight size={17} /></Link>
            <span className="age-note"><span className="age-dot" /> For adults 18 and over</span>
          </div>
          <div className="hero-social-proof">
            <div className="avatar-stack" aria-hidden="true">
              <span className="avatar avatar-peach">J</span>
              <span className="avatar avatar-lilac">M</span>
              <span className="avatar avatar-sage">A</span>
            </div>
            <span>Make room for meaningful connections.</span>
          </div>
        </div>

        <div className="hero-art" aria-label="Illustration of people connecting">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-sun"><Heart size={36} fill="currentColor" /></div>
          <div className="art-card art-card-one">
            <span className="art-avatar art-avatar-one">J</span>
            <span><strong>Jamie, 28</strong><small>Sunday walks &amp; good coffee</small></span>
            <span className="art-heart"><Heart size={16} fill="currentColor" /></span>
          </div>
          <div className="art-card art-card-two">
            <span className="art-avatar art-avatar-two">R</span>
            <span><strong>Riley, 31</strong><small>Looking for something real</small></span>
            <span className="art-heart"><Heart size={16} fill="currentColor" /></span>
          </div>
          <div className="art-note"><span>✨</span> Same book club!</div>
          <div className="art-caption">A little less swiping.<br />A lot more <em>connection.</em></div>
        </div>
      </section>

      <section className="value-section">
        <div className="section-heading">
          <span className="eyebrow">A BETTER WAY TO MEET</span>
          <h2>Connection, with a little more <em>heart.</em></h2>
        </div>
        <div className="value-grid">
          {values.map(({ icon: Icon, title, text }) => (
            <article className="value-card" key={title}>
              <span className="value-icon"><Icon size={21} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <footer className="landing-footer">
        <Link href="/" className="brand brand-muted">
          <span className="brand-mark"><Heart size={15} fill="currentColor" /></span>
          <span>heartlink</span>
        </Link>
        <span>Thoughtful connections. Adults 18+.</span>
      </footer>
    </main>
  );
}
