// Content for the public landing page at /welcome, which Alvin shares with
// parents of prospective athletes. Everything here is public: never put a real
// athlete's name, clips, test results or health details in this file.

/** Main call to action. Set href to Alvin's real contact link before sharing. */
export const LANDING_CTA = {
  label: "Talk to Alvin",
  // TODO: replace with Alvin's real email, phone (tel:) or booking link.
  href: "mailto:?subject=Speed%20training%20with%20Alvin%20Harrison",
  note: "Reach out to ask about an assessment and getting your family set up in the app.",
};

export const LANDING_FAQ: { q: string; a: string }[] = [
  {
    q: "Who is the program for?",
    a: "Young athletes in field and court sports who want to get faster and stay healthy: soccer, football, basketball, track and more. Alvin works with each athlete at their own level.",
  },
  {
    q: "Do I need to film every session?",
    a: "No. Film the reps that matter, a few seconds each is plenty. You can upload a whole batch from your phone after practice and sort them later.",
  },
  {
    q: "Who can see my athlete's videos?",
    a: "Only the people you invite. Clips are private by default; you choose which ones the coach sees, and nothing is ever public.",
  },
  {
    q: "We already work with a physical therapist. Can they join?",
    a: "Yes. Invite them and they can add notes, goals and any training restrictions, so the coach always knows what to hold back on.",
  },
  {
    q: "Does my athlete need their own account?",
    a: "No. Most families have a parent run the account. Athletes can get their own sign-in later if you want.",
  },
];
