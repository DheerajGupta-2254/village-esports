export type Category = "solo" | "duo" | "squad";
export type TournamentStatus = "upcoming" | "live" | "completed" | "draft";
export type RegistrationStatus = "pending" | "approved" | "rejected";
export type Role = "player" | "admin";
export type PaymentStatus = "pending" | "paid" | "rejected";
export interface Profile {
  id: string;
  email: string;
  name: string;
  role: Role;
}
export interface Tournament {
  id: string;
  title: string;
  category: Category;
  description: string;
  starts_at: string;
  map: string;
  max_slots: number;
  prize: string;
  status: TournamentStatus;
  registered: number;
  entry_fee_paise: number;
}
export interface Player {
  name: string;
  mobile: string;
  uid: string;
  ign: string;
}
export interface Registration {
  id: string;
  tournament_id: string;
  owner_id: string;
  team_name: string;
  members: Player[];
  status: RegistrationStatus;
  entry_fee_paise: number;
  payment_status: PaymentStatus;
  created_at: string;
}
export interface Result {
  id: string;
  tournament_id: string;
  registration_id: string;
  team_name: string;
  place: number;
  kills: number;
  points: number;
}
export interface Room {
  tournament_id: string;
  room_id: string;
  password: string;
}
export const CATEGORY_SIZE: Record<Category, number> = {
  solo: 1,
  duo: 2,
  squad: 4,
};
