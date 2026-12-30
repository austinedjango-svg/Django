import { notFound } from "next/navigation";
import { MessageThread } from "@/components/MessageThread";
import { requireProfile } from "@/lib/auth";

export default async function MessagesPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { supabase, user } = await requireProfile();
  const { matchId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(matchId)) notFound();

  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select("id, user_a, user_b")
    .eq("id", matchId)
    .maybeSingle();
  if (matchError) throw new Error("Could not load this conversation.");
  if (!match) notFound();

  const peerId = match.user_a === user.id ? match.user_b : match.user_a;
  const [{ data: peer, error: peerError }, { data: messages, error: messagesError }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", peerId).maybeSingle(),
    supabase
      .from("messages")
      .select("id, match_id, sender_id, body, created_at")
      .eq("match_id", match.id)
      .order("created_at", { ascending: true })
      .limit(200),
  ]);
  if (peerError || messagesError) throw new Error("Could not load this conversation.");
  if (!peer) notFound();

  return (
    <section>
      <h1 className="conversation-title">A conversation with {peer.display_name}</h1>
      <p className="page-intro" style={{ marginBottom: 18 }}>
        A mutual match means you both chose to connect. Keep it kind and take it at your pace.
      </p>
      <MessageThread
        matchId={match.id}
        currentUserId={user.id}
        peerName={peer.display_name}
        initialMessages={messages ?? []}
      />
    </section>
  );
}
