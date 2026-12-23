import type { Tournament } from "./types";
const future = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString();
export const seedTournaments: Tournament[] = [
  {
    id: "solo-showdown",
    title: "Village Solo Showdown",
    category: "solo",
    description:
      "Every player for themselves. Prove your aim, survival instincts and strategy in a three-match battle royale.",
    starts_at: future(2),
    map: "Bermuda",
    max_slots: 48,
    prize: "Champion title + featured winner",
    status: "upcoming",
    registered: 0,
    entry_fee_paise: 0,
  },
  {
    id: "duo-rivals",
    title: "Duo Rivals Cup",
    category: "duo",
    description:
      "Bring your partner, coordinate your attacks and dominate the battleground in this competitive duo tournament.",
    starts_at: future(4),
    map: "Purgatory",
    max_slots: 24,
    prize: "Winner spotlight + champion badges",
    status: "upcoming",
    registered: 0,
    entry_fee_paise: 0,
  },
  {
    id: "squad-warzone",
    title: "Squad Warzone",
    category: "squad",
    description:
      "Four players. One mission. Rally your best squad and battle for village bragging rights.",
    starts_at: future(6),
    map: "Kalahari",
    max_slots: 12,
    prize: "Squad champion title + feature",
    status: "upcoming",
    registered: 0,
    entry_fee_paise: 0,
  },
];
