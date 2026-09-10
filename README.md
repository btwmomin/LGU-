# Section G Schedule

Build a sleek, modern, mobile-first web app called "LGU Section & Schedule" with a dark theme by default. The app is dedicated exclusively to BS-SC Section G  batch Fa 2026



students.



Please design the UI and features with the following exact layout and specifications:



1. Header & Branding:



At the very top, prominently display a title badge or header showing: "BS-SC Section G".



Include a clean status indicator or a "Last Updated" badge so students know when the schedule was refreshed.



2. Day Selection Tabs:



Below the header, add a horizontal scrolling or clean tab layout for the days of the week (Monday, Tuesday, Wednesday, Thursday, Friday, Saturday). schedule view below to show that specific day's routine.



Clicking a day tab smoothly updates the Automatically detect and highlight/select today's day by default when the app opens.



3. Google Classroom-Style Card Tiles (The Core Layout):



Display the schedule for the selected day using vertical card tiles, heavily inspired by Google Classroom class cards.



Each Lecture Card tile must clearly display:



Subject Name (bold and prominent)



Teacher/Instructor Name



Timing (e.g., "2:00 PM 3:00 PM")



Room Number / Location badge



**Special Break Tiles: If there is a break (like prayer break, lunch, or a gap), render a distinct, differently styled tile (e.g., subtle warning or neutral outline color) explicitly labeled "BREAK" with its timing (e.g., "3:00 PM 5:00 PM").



4. Data Management & Updates:



Use a backend database (like Supabase, which Lovable integrates easily) or a mock data structure so that schedule entries can be easily updated whenever the department changes the timetable.



Add a pull-to-refresh or a manual refresh button so students can fetch the latest updates instantly.



5. Visual Theme & Polish:



Enforce a clean, premium **Dark Theme** across the entire app (deep charcoal/black background, crisp white text, subtle grey borders for cards, and soft



accent colors like blue or purple for active states).



Make it fully responsive and optimized for mobile phone screens since students will open it on their phones.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://lgu.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1b39c574-0c52-4311-a929-8fe78b7ff4ce).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
