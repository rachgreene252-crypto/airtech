import type { Person } from "./types";

/**
 * Source: completed client questionnaire §10.1, which names a Managing
 * Director and one member of senior management "at minimum" to appear on the
 * site. Photography for the MD supplied directly (2026-09-09, ASSETS/founder.png)
 * for use on the site. Bio text for either person is still not supplied —
 * left undefined rather than invented. See docs/OPEN_DECISIONS.md.
 */
export const team: Person[] = [
  {
    id: "manoj-bhansali",
    name: "Manoj Bhansali",
    role: "Managing Director",
    photo: { src: "/images/team/founder-manoj-bhansali.jpg", alt: "Manoj Bhansali, Managing Director of Airtech Industries" },
    status: "client_confirmed",
  },
  // Awaiting full name and job title from the client ("Ji" is an honorific, not
  // a surname). Kept as a record but held back from the site until confirmed.
  { id: "ashok-ji", name: "Ashok Ji", role: "Senior Management", status: "needs_verification" },
];

/** People cleared for publication: only verified or client-confirmed records render. */
export function getTeam() {
  return team.filter((p) => p.status === "verified" || p.status === "client_confirmed");
}
