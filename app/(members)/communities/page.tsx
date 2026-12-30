import { UsersRound } from "lucide-react";
import { joinCommunity, leaveCommunity } from "@/app/actions";
import { requireProfile } from "@/lib/auth";

export default async function CommunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ joined?: string; error?: string }>;
}) {
  const { supabase, user } = await requireProfile();
  const [{ data: communities, error: communitiesError }, { data: memberships, error: membershipsError }] =
    await Promise.all([
      supabase.from("communities").select("id, name, slug, description, emoji").order("name"),
      supabase.from("community_members").select("community_id").eq("user_id", user.id),
    ]);
  if (communitiesError || membershipsError) {
    throw new Error("Could not load communities.");
  }

  const joinedIds = new Set((memberships ?? []).map((membership) => membership.community_id));
  const { joined, error } = await searchParams;

  return (
    <section>
      <div className="page-title-row">
        <div>
          <span className="section-label"><UsersRound size={14} /> FIND YOUR PEOPLE</span>
          <h1>Shared interests, easy starts.</h1>
          <p className="page-intro">Join a community and discover people who enjoy the same things you do.</p>
        </div>
      </div>
      {joined && <p className="notice">You’re in! Your interests can help spark a good conversation.</p>}
      {error && <p className="notice notice-rose">We couldn’t update your community membership. Please try again.</p>}
      <div className="community-grid">
        {(communities ?? []).map((community) => {
          const isMember = joinedIds.has(community.id);
          return (
            <article className="community-card" key={community.id}>
              <div className="community-top">
                <span className="community-emoji" aria-hidden="true">{community.emoji}</span>
                <div>
                  <h2>{community.name}</h2>
                  <p>{community.description}</p>
                </div>
              </div>
              <p className="community-members">A place to meet through shared interests.</p>
              {isMember ? (
                <form action={leaveCommunity}>
                  <input type="hidden" name="community_id" value={community.id} />
                  <button className="button button-outline" type="submit">Joined · Leave</button>
                </form>
              ) : (
                <form action={joinCommunity}>
                  <input type="hidden" name="community_id" value={community.id} />
                  <button className="button" type="submit">Join community</button>
                </form>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
