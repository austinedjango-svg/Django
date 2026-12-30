import { redirect } from "next/navigation";
import { Heart } from "lucide-react";
import { saveProfile } from "@/app/actions";
import { requireUser } from "@/lib/auth";

const interests = [
  "Books", "Hiking", "Cooking", "Live music", "Art", "Travel",
  "Movies", "Fitness", "Coffee", "Nature", "Games", "Volunteering",
];

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { supabase, user } = await requireUser();
  const { data: existing, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not check your profile.");
  if (existing) redirect("/discover");

  const { error: formError } = await searchParams;
  const metadataName = String(user.user_metadata.display_name ?? "");
  const metadataBirthDate = String(user.user_metadata.birth_date ?? "");
  const maxDate = new Date();
  maxDate.setUTCFullYear(maxDate.getUTCFullYear() - 18);
  const dateLimit = maxDate.toISOString().slice(0, 10);

  return (
    <section>
      <div className="page-title-row">
        <div>
          <span className="section-label"><Heart size={14} /> MAKE IT YOU</span>
          <h1>Your story starts here.</h1>
          <p className="page-intro">A few details help people get to know the real you.</p>
        </div>
      </div>
      {formError && <p className="form-alert" role="alert">Please check your details and try again. You must be 18 or older.</p>}
      <div className="auth-card" style={{ width: "100%", maxWidth: 720, padding: 26 }}>
        <form action={saveProfile} className="form-stack profile-form">
          <label>What should people call you?
            <input name="display_name" type="text" defaultValue={metadataName} maxLength={50} required />
          </label>
          <label>Date of birth
            <input name="birth_date" type="date" defaultValue={metadataBirthDate} max={dateLimit} required />
            <span className="field-hint">Your birthday stays private. Heartlink is for adults 18+.</span>
          </label>
          <label>What are you looking for?
            <select name="relationship_goal" defaultValue="long_term" required>
              <option value="long_term">A long-term relationship</option>
              <option value="life_partner">A life partner</option>
              <option value="open_to_see">Open to seeing where it goes</option>
            </select>
          </label>
          <label>City <span className="field-hint">Optional; city only, never your exact location.</span>
            <input name="city" type="text" placeholder="e.g. Portland" maxLength={80} />
          </label>
          <label>Gender <span className="field-hint">Optional</span>
            <input name="gender" type="text" placeholder="How do you describe yourself?" maxLength={40} />
          </label>
          <label className="span-two">A little about you
            <textarea name="bio" placeholder="What makes you, you?" maxLength={400} />
            <span className="field-hint">Up to 400 characters.</span>
          </label>
          <fieldset className="span-two" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="form-stack" style={{ display: "block", marginBottom: 8, color: "#554a4c", fontSize: 12, fontWeight: 600 }}>
              Things you enjoy <span className="field-hint">Choose a few to find shared interests.</span>
            </legend>
            <div className="interest-options">
              {interests.map((interest) => (
                <label className="interest-option" key={interest}>
                  <input type="checkbox" name="interests" value={interest} />
                  {interest}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="span-two">
            <button className="button button-full" type="submit">Save profile and meet people</button>
          </div>
        </form>
      </div>
    </section>
  );
}
