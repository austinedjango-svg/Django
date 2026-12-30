import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";

export default async function MatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const { supabase, user } = await requireProfile();
  const [{ data: matchesA, error: errorA }, { data: matchesB, error: errorB }] = await Promise.all([
    supabase.from("matches").select("id, user_a, user_b, created_at").eq("user_a", user.id),
    supabase.from("matches").select("id, user_a, user_b, created_at").eq("user_b", user.id),
  ]);
  if (errorA || errorB) throw new Error("Could not load your matches.");
  const matches = [...(matchesA ?? []), ...(matchesB ?? [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const peerIds = matches.map((match) => match.user_a === user.id ? match.user_b : match.user_a);
  const { data: people, error: peopleError } = peerIds.length
    ? await supabase.from("profiles").select("id, display_name, bio").in("id", peerIds)
    : { data: [], error: null };
  if (peopleError) throw new Error("Could not load your matches.");
  const peopleById = new Map((people ?? []).map((person) => [person.id, person]));
  const { new: newMatch } = await searchParams;

  return (
    <section>
      <div className="page-title-row">
        <div>
          <span className="section-label"><Heart size={14} /> IT’S MUTUAL</span>
          <h1>Good things, both ways.</h1>
          <p className="page-intro">When you both choose to connect, your conversation can begin here.</p>
        </div>
      </div>
      {newMatch && <div className="match-new">It’s a match! You both liked each other. Say hello when you’re ready. 💗</div>}
      {matches.length ? (
        <div className="matches-list">
          {matches.map((match) => {
            const peerId = match.user_a === user.id ? match.user_b : match.user_a;
            const person = peopleById.get(peerId);
            if (!person) return null;
            return (
              <article className="match-card" key={match.id}>
                <div className="match-person">
                  <span className="match-avatar">{person.display_name.slice(0, 1).toUpperCase()}</span>
                  <span>
                    <strong>{person.display_name}</strong>
                    <small>{person.bio || "Your mutual connection is ready when you are."}</small>
                  </span>
                </div>
                <Link className="button" href={`/messages/${match.id}`}>
                  <MessageCircle size={15} /> Say hello
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon"><Heart size={23} /></span>
          <h2>Meaningful is mutual.</h2>
          <p>When you and someone else both like each other, your match and private chat will show up here.</p>
          <Link href="/discover" className="button button-small">Explore profiles</Link>
        </div>
      )}
    </section>
  );
}
