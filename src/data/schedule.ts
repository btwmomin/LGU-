export type Slot =
  | {
      kind: "class";
      subject: string;
      teacher: string;
      start: string;
      end: string;
      room: string;
    }
  | { kind: "break"; label: string; start: string; end: string };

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

// Update this whenever the department changes the timetable.
export const LAST_UPDATED = "9 Sep 2026";

export const SCHEDULE: Record<Day, Slot[]> = {
  Monday: [
    {
      kind: "class",
      subject: "Introduction to Sociology",
      teacher: "Dr. Ayesha Khan",
      start: "9:00 AM",
      end: "10:30 AM",
      room: "C-201",
    },
    {
      kind: "class",
      subject: "Functional English",
      teacher: "Ms. Hira Nadeem",
      start: "10:30 AM",
      end: "12:00 PM",
      room: "C-204",
    },
    { kind: "break", label: "Prayer Break", start: "12:00 PM", end: "1:00 PM" },
    {
      kind: "class",
      subject: "Applied Statistics",
      teacher: "Mr. Bilal Raza",
      start: "1:00 PM",
      end: "2:30 PM",
      room: "B-105",
    },
  ],
  Tuesday: [
    {
      kind: "class",
      subject: "Pakistan Studies",
      teacher: "Dr. Saad Iqbal",
      start: "9:30 AM",
      end: "11:00 AM",
      room: "C-110",
    },
    { kind: "break", label: "Gap", start: "11:00 AM", end: "12:00 PM" },
    {
      kind: "class",
      subject: "Social Psychology",
      teacher: "Ms. Rabia Tariq",
      start: "12:00 PM",
      end: "1:30 PM",
      room: "C-201",
    },
  ],
  Wednesday: [
    {
      kind: "class",
      subject: "Computer Applications",
      teacher: "Mr. Usman Sheikh",
      start: "9:00 AM",
      end: "10:30 AM",
      room: "Lab-3",
    },
    {
      kind: "class",
      subject: "Introduction to Sociology",
      teacher: "Dr. Ayesha Khan",
      start: "10:30 AM",
      end: "12:00 PM",
      room: "C-201",
    },
    { kind: "break", label: "Lunch Break", start: "12:00 PM", end: "1:00 PM" },
    {
      kind: "class",
      subject: "Functional English",
      teacher: "Ms. Hira Nadeem",
      start: "1:00 PM",
      end: "2:30 PM",
      room: "C-204",
    },
  ],
  Thursday: [
    {
      kind: "class",
      subject: "Applied Statistics",
      teacher: "Mr. Bilal Raza",
      start: "11:00 AM",
      end: "12:30 PM",
      room: "B-105",
    },
    { kind: "break", label: "Prayer Break", start: "12:30 PM", end: "1:30 PM" },
    {
      kind: "class",
      subject: "Social Psychology",
      teacher: "Ms. Rabia Tariq",
      start: "1:30 PM",
      end: "3:00 PM",
      room: "C-201",
    },
    { kind: "break", label: "Break", start: "3:00 PM", end: "5:00 PM" },
    {
      kind: "class",
      subject: "Research Methods",
      teacher: "Dr. Saad Iqbal",
      start: "5:00 PM",
      end: "6:30 PM",
      room: "C-110",
    },
  ],
  Friday: [
    {
      kind: "class",
      subject: "Research Methods",
      teacher: "Dr. Saad Iqbal",
      start: "9:00 AM",
      end: "10:30 AM",
      room: "C-110",
    },
    { kind: "break", label: "Jumu'ah Break", start: "12:00 PM", end: "2:30 PM" },
    {
      kind: "class",
      subject: "Computer Applications",
      teacher: "Mr. Usman Sheikh",
      start: "2:30 PM",
      end: "4:00 PM",
      room: "Lab-3",
    },
  ],
  Saturday: [],
};
