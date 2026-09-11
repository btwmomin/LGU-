const JOKES = [
  "Oh good, you opened your schedule. So proud of you.",
  "Checking your timetable again? It hasn't changed. Neither have you.",
  "Wow, a schedule app. Planning to actually attend class this time?",
  "Your classes missed you. Just kidding, they didn't notice.",
  "Yes, the 8 AM class is still real. No, it's not a bug.",
  "Looking at Friday's schedule like it's going to change. It won't.",
  "Study hard, they said. It'll be fun, they said.",
  "You have a break coming up. You've earned it by... opening this app.",
  "The timetable loads faster than your GPA recovers.",
  "Free period? Finally, time to question your life choices.",
  "Another day, another lecture you'll forget by lunch.",
  "Your teacher believes in you. That's one of us, anyway.",
  "Attendance: the one thing lower than your motivation.",
  "Don't worry, the exam will be 'easy'. — every teacher, ever.",
  "You vs. the alarm clock. The alarm clock is winning.",
  "A schedule app won't save you, but hey, it's a start.",
  "Congrats on being early to check when you're late.",
  "BSCS: Basically Students Crying Silently.",
  "The lab is on the ground floor. Your will to live is in the basement.",
  "Keep scrolling, the classes aren't going anywhere. Sadly.",
];

export function randomJoke(except?: string): string {
  const pool = JOKES.filter((j) => j !== except);
  return pool[Math.floor(Math.random() * pool.length)] ?? JOKES[0]!;
}
