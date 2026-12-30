import Link from "next/link";
import { Compass, Heart, MapPin, Sparkles, UsersRound } from "lucide-react";
import { blockProfile, likeProfile, reportProfile } from "@/app/actions";
import { requireProfile } from "@/lib/auth";

function goalText(goal: string) {
  if (goal === "life_partner") return "Looking for a life partner";
  if (goal === "open_to_see") return "Open to seeing where it goes";
  return "Looking for a long-term relationship";
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ liked?: string; blocked?: string; reported?: string; error?: string }>;
}) {
  const { supabase, user } = await requireProfile();
  const [
    { data: sentLikes, error: likesError },
    { data: candidates, error: profilesError },
    { data: memberships, error: membershipsError },
  ] = await Promise.all([
    supabase.from("likes").select("liked_id").eq("liker_id", user.id),
    supabase
      .from("profiles")
      .select("id, display_name, age_years, relationship_goal, city, bio, interests")
      .neq("id", user.id)
      .order("created_at", { ascending: false })
      .limit(48),
    supabase.from("community_members").select("community_id").eq("user_id", user.id),
  ]);
  if (likesError || profilesError || membershipsError) throw new Error("Could not load discovery.");

  const alreadyLiked = new Set((sentLikes ?? []).map((like) => like.liked_id));
  const profiles = (candidates ?? []).filter((candidate) => !alreadyLiked.has(candidate.id)).slice(0, 24);
  const communityIds = [...new Set((memberships ?? []).map((membership) => membership.community_id))];
  const [{ data: sharedMemberships, error: sharedError }, { data: communities, error: communityError }] =
    communityIds.length
      ? await Promise.all([
          supabase
            .from("community_members")
            .select("user_id, community_id")
            .in("community_id", communityIds)
            .neq("user_id", user.id),
          supabase.from("communities").select("id, name").in("id", communityIds),
        ])
      : [{ data: [], error: null }, { data: [], error: null }];
  if (sharedError || communityError) throw new Error("Could not load shared communities.");
  const communityNames = new Map((communities ?? []).map((community) => [community.id, community.name]));
  const sharedByUser = new Map<string, string[]>();
  for (const membership of sharedMemberships ?? []) {
    const name = communityNames.get(membership.community_id);
    if (name) sharedByUser.set(membership.user_id, [...(sharedByUser.get(membership.user_id) ?? []), name]);
  }
  const { liked, blocked, reported, error } = await searchParams;

  return (
    <section>
      <div className="page-title-row">
        <div>
          <span className="section-label"><Compass size={14} /> A GOOD PLACE TO START</span>
          <h1>Meet someone new.</h1>
          <p className="page-intro">
            Find people with shared interests and a similar idea of what they’re looking for.
          </p>
        </div>
        <Link className="button button-outline button-small" href="/communities">
          <UsersRound size={15} /> Find your people
        </Link>
      </div>
      {liked && <p className="notice">Like sent — if it’s mutual, you’ll be able to start a conversation.</p>}
      {blocked && <p className="notice">That profile has been blocked and won’t appear in your discovery feed.</p>}
      {reported && <p className="notice">Thanks for letting us know. Your report was submitted for review.</p>}
      {error && <p className="notice notice-rose">Something went wrong. Please try again.</p>}
      {profiles.length ? (
        <div className="profile-grid">
          {profiles.map((person, index) => (
            <article className="profile-card" key={person.id}>
              <div className={`profile-cover cover-${index % 4}`}>
                <span className="profile-avatar">{person.display_name.slice(0, 1).toUpperCase()}</span>
              </div>
              <div className="profile-body">
                <div className="profile-meta">
                  <span>{person.display_name}, {person.age_years}</span>
                </div>
                <div className="profile-city">
                  {person.city ? <><MapPin size={12} /> {person.city}</> : "Getting to know new people"}
                </div>
                <p className="profile-bio">{person.bio || "Looking forward to meeting someone kind and curious."}</p>
                <ul className="tag-list">
                  {[...(person.interests ?? []), ...(sharedByUser.get(person.id) ?? []).map((name) => `In ${name}`)]
                    .slice(0, 4)
                    .map((interest) => <li key={interest}>{interest}</li>)}
                </ul>
                <div className="goal-label"><Sparkles size={12} /> {goalText(person.relationship_goal)}</div>
                <div className="profile-actions">
                  <form action={likeProfile} className="like-form">
                    <input type="hidden" name="profile_id" value={person.id} />
                    <button type="submit" className="button"><Heart size={15} /> Like</button>
                  </form>
                  <form action={blockProfile} className="block-form">
                    <input type="hidden" name="profile_id" value={person.id} />
                    <button type="submit" className="button button-quiet" aria-label={`Block ${person.display_name}`}>Block</button>
                  </form>
                </div>
                <form action={reportProfile} className="report-form">
                  <input type="hidden" name="profile_id" value={person.id} />
                  <select name="reason" aria-label={`Reason for reporting ${person.display_name}`} defaultValue="Concern about behavior">
                    <option>Concern about behavior</option>
                    <option>Fake or misleading profile</option>
                    <option>Inappropriate content</option>
                    <option>Other safety concern</option>
                  </select>
                  <button type="submit">Report</button>
                </form>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon"><Heart size={23} /></span>
          <h2>Your next connection could start anywhere.</h2>
          <p>
            You’ve seen everyone available right now. Join a community to find people through
            shared interests, and check back as more members create profiles.
          </p>
          <Link href="/communities" className="button button-small"><UsersRound size={15} /> Explore communities</Link>
        </div>
      )}
      <p className="field-hint" style={{ marginTop: 20, textAlign: "center" }}>
        Your exact location and date of birth are never shown. Heartlink is for adults 18+.
      </p>
    </section>
  );
}
