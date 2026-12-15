// Content for the public landing page at /welcome, which Alvin shares with
// parents of prospective athletes. Everything here is public: never put a real
// athlete's name, clips, test results or health details in this file.

/** Main call to action: parents email Alvin directly. */
export const LANDING_CTA = {
  label: "Contact Alvin",
  href: "mailto:imalvinharrison@gmail.com?subject=Speed%20training%20for%20my%20athlete",
  note: "Reach out to ask about a running assessment, including how Alvin works around past injuries.",
};

export const LANDING_FAQ: { q: string; a: string }[] = [
  {
    q: "Who is the program for?",
    a: "Young athletes in field and court sports who want to stay healthy, move better and get faster: soccer, football, basketball, track and more. Alvin works with each athlete at their own level.",
  },
  {
    q: "My child is coming back from an injury. Is this right for them?",
    a: "Often, yes. Alvin works alongside your physical therapist, follows any restriction they set, and rebuilds speed gradually. Get clearance from your doctor or PT first, then invite them into the app so everyone works from the same plan.",
  },
  {
    q: "Is this only for kids who want to be faster?",
    a: "No. Good running mechanics help every young athlete move more efficiently and take stress off growing joints. Speed is a bonus that comes with moving well.",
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
