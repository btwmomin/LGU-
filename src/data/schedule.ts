export type Day =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday";

export const DAYS: Day[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export type Entry = {
  id: string;
  day: string;
  sort_order: number;
  kind: string;
  subject: string | null;
  teacher: string | null;
  room: string | null;
  start_time: string;
  end_time: string;
  updated_at: string;
};
