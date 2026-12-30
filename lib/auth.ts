import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  return { supabase, user };
}

export async function requireProfile() {
  const { supabase, user } = await requireUser();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, display_name, age_years, gender, relationship_goal, city, bio, interests")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error("Could not load your profile.");
  if (!profile) redirect("/onboarding");
  return { supabase, user, profile };
}
