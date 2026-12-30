"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function isAdult(birthDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return false;
  const parsed = new Date(`${birthDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== birthDate) {
    return false;
  }
  const today = new Date();
  const cutoff = new Date(Date.UTC(today.getUTCFullYear() - 18, today.getUTCMonth(), today.getUTCDate()));
  return parsed <= cutoff;
}

async function getUserOrRedirect() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  return { supabase, user };
}

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirect("/login?error=invalid");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) redirect("/login?error=invalid");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profileError) throw new Error("Could not load your profile.");
  redirect(profile ? "/discover" : "/onboarding");
}

export async function signUp(formData: FormData) {
  const displayName = String(formData.get("display_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const birthDate = String(formData.get("birth_date") ?? "");

  if (!displayName || displayName.length > 50 || !email || password.length < 8) {
    redirect("/signup?error=invalid");
  }
  if (!isAdult(birthDate)) redirect("/signup?error=adult");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName, birth_date: birthDate } },
  });
  if (error) redirect("/signup?error=invalid");
  if (!data.session) redirect("/verify-email");
  redirect("/onboarding");
}

export async function signOut() {
  const { supabase } = await getUserOrRedirect();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Could not sign out.");
  redirect("/");
}

export async function saveProfile(formData: FormData) {
  const { supabase, user } = await getUserOrRedirect();
  const displayName = String(formData.get("display_name") ?? "").trim();
  const birthDate = String(formData.get("birth_date") ?? user.user_metadata.birth_date ?? "");
  const gender = String(formData.get("gender") ?? "").trim().slice(0, 40);
  const relationshipGoal = String(formData.get("relationship_goal") ?? "");
  const city = String(formData.get("city") ?? "").trim().slice(0, 80);
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 400);
  const interests = formData.getAll("interests").map(String).slice(0, 12);
  const validGoals = ["long_term", "life_partner", "open_to_see"];

  if (
    !displayName ||
    displayName.length > 50 ||
    !isAdult(birthDate) ||
    !validGoals.includes(relationshipGoal)
  ) {
    redirect("/onboarding?error=invalid");
  }

  const { error: birthDateError } = await supabase.from("private_birth_dates").upsert({
    id: user.id,
    birth_date: birthDate,
  });
  if (birthDateError) throw new Error("Could not save your private birth date.");

  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    display_name: displayName,
    gender,
    relationship_goal: relationshipGoal,
    city,
    bio,
    interests,
  });
  if (error) throw new Error("Could not save your profile.");
  revalidatePath("/discover");
  redirect("/discover");
}

export async function likeProfile(formData: FormData) {
  const { supabase, user } = await getUserOrRedirect();
  const targetId = String(formData.get("profile_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(targetId) || targetId === user.id) {
    redirect("/discover?error=profile");
  }

  const { error } = await supabase.from("likes").upsert(
    { liker_id: user.id, liked_id: targetId },
    { onConflict: "liker_id,liked_id", ignoreDuplicates: true },
  );
  if (error) throw new Error("Could not send your like.");

  const [userA, userB] = user.id < targetId ? [user.id, targetId] : [targetId, user.id];
  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select("id")
    .eq("user_a", userA)
    .eq("user_b", userB)
    .maybeSingle();
  if (matchError) throw new Error("Could not check for a match.");
  redirect(match ? "/matches?new=1" : "/discover?liked=1");
}

export async function joinCommunity(formData: FormData) {
  const { supabase, user } = await getUserOrRedirect();
  const communityId = String(formData.get("community_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(communityId)) redirect("/communities?error=community");

  const { error } = await supabase.from("community_members").upsert(
    { community_id: communityId, user_id: user.id },
    { onConflict: "community_id,user_id", ignoreDuplicates: true },
  );
  if (error) throw new Error("Could not join the community.");
  revalidatePath("/communities");
  redirect("/communities?joined=1");
}

export async function leaveCommunity(formData: FormData) {
  const { supabase, user } = await getUserOrRedirect();
  const communityId = String(formData.get("community_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(communityId)) redirect("/communities?error=community");

  const { error } = await supabase
    .from("community_members")
    .delete()
    .eq("community_id", communityId)
    .eq("user_id", user.id);
  if (error) throw new Error("Could not leave the community.");
  revalidatePath("/communities");
  redirect("/communities");
}

export async function sendMessage(matchId: string, formData: FormData) {
  const { supabase, user } = await getUserOrRedirect();
  const body = String(formData.get("body") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(matchId) || !body || body.length > 2000) {
    redirect(`/messages/${matchId}?error=message`);
  }

  const { error } = await supabase.from("messages").insert({
    match_id: matchId,
    sender_id: user.id,
    body,
  });
  if (error) throw new Error("Could not send your message.");
  revalidatePath(`/messages/${matchId}`);
}

export async function blockProfile(formData: FormData) {
  const { supabase, user } = await getUserOrRedirect();
  const targetId = String(formData.get("profile_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(targetId) || targetId === user.id) {
    redirect("/discover?error=profile");
  }

  const { error } = await supabase.from("blocks").upsert(
    { blocker_id: user.id, blocked_id: targetId },
    { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true },
  );
  if (error) throw new Error("Could not block this person.");
  revalidatePath("/discover");
  revalidatePath("/matches");
  redirect("/discover?blocked=1");
}

export async function reportProfile(formData: FormData) {
  const { supabase, user } = await getUserOrRedirect();
  const targetId = String(formData.get("profile_id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (!/^[0-9a-f-]{36}$/i.test(targetId) || targetId === user.id || !reason) {
    redirect("/discover?error=report");
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    reported_id: targetId,
    reason,
  });
  if (error) throw new Error("Could not submit your report.");
  redirect("/discover?reported=1");
}
