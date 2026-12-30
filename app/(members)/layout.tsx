import Link from "next/link";
import { Compass, Heart, LogOut, MessageCircle, UsersRound } from "lucide-react";
import { signOut } from "@/app/actions";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const links = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/communities", label: "Communities", icon: UsersRound },
  { href: "/matches", label: "Matches", icon: Heart },
  { href: "/matches", label: "Messages", icon: MessageCircle },
];

export default async function MembersLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { supabase, user } = await requireUser();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load your account.");
  const name = profile?.display_name ?? String(user.user_metadata.display_name ?? "Your profile");

  return (
    <div className="member-shell">
      <aside className="member-sidebar">
        <Link href="/discover" className="brand member-brand">
          <span className="brand-mark"><Heart size={18} fill="currentColor" /></span>
          <span>heartlink</span>
        </Link>
        <nav className="member-nav" aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => (
            <Link href={href} key={label}>
              <Icon size={18} strokeWidth={1.8} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="member-sidebar-note">
          <strong>Good connections take care.</strong>
          <p>Be kind, keep your boundaries, and tell us if something feels off.</p>
        </div>
        <div className="member-sidebar-bottom">
          <div className="member-user">
            <span className="member-avatar">{name.slice(0, 1).toUpperCase()}</span>
            <span className="member-user-name">{name}</span>
          </div>
          <form action={signOut}>
            <button className="signout-button" type="submit" aria-label="Log out" title="Log out">
              <LogOut size={17} />
            </button>
          </form>
        </div>
      </aside>
      <main className="member-main">
        <div className="member-topbar">
          <Link href="/discover" className="brand">
            <span className="brand-mark"><Heart size={16} fill="currentColor" /></span>
            <span>heartlink</span>
          </Link>
          <div className="member-user">
            <span className="member-avatar">{name.slice(0, 1).toUpperCase()}</span>
            <span className="member-user-name">{name}</span>
          </div>
        </div>
        <div className="member-main-inner">{children}</div>
      </main>
    </div>
  );
}
