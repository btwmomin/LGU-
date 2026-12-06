import { useState } from "react";
import {
  BellRing,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const GUIDE_STEPS = [
  {
    title: "Your timetable, ready to go",
    description:
      "See each class's subject, room, teacher and time. Your saved schedule stays available offline.",
    Icon: CalendarDays,
  },
  {
    title: "Switch days in one tap",
    description:
      "Choose a weekday across the top of your timetable to jump straight to that day's classes.",
    Icon: CalendarDays,
  },
  {
    title: "Keep profiles separate",
    description:
      "Open the side menu to add a profile or switch between saved student timetables.",
    Icon: UsersRound,
  },
  {
    title: "Bring your study tools together",
    description:
      "Connect Google Classroom for assignments, due dates and materials. Student Portal opens LGU's official site. Both need internet.",
    Icon: GraduationCap,
  },
  {
    title: "Make it fit your day",
    description:
      "Set class reminders with the bell, and use the theme button to switch between light and dark.",
    Icon: BellRing,
  },
] as const;

type AppTutorialProps = {
  onClose: () => void;
};

export function AppTutorial({ onClose }: AppTutorialProps) {
  const [activeStep, setActiveStep] = useState(0);
  const step = GUIDE_STEPS[activeStep];
  if (!step) return null;

  const StepIcon = step.Icon;
  const isLastStep = activeStep === GUIDE_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-title"
      className="fixed inset-0 z-[70] flex min-h-dvh flex-col bg-background"
    >
      <header className="flex items-center justify-between border-b border-border px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div>
          <p className="text-sm font-bold text-foreground">Schedule X</p>
          <p className="mt-0.5 text-xs text-muted-foreground">App tutorial</p>
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          {activeStep + 1} of {GUIDE_STEPS.length}
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-8">
        <div className="mb-7 grid h-16 w-16 place-items-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
          <StepIcon aria-hidden="true" className="h-8 w-8" strokeWidth={1.8} />
        </div>

        <div className="mb-6 flex gap-2" aria-label="Tutorial progress">
          {GUIDE_STEPS.map((guideStep, index) => (
            <span
              key={guideStep.title}
              aria-current={index === activeStep ? "step" : undefined}
              className={`h-1.5 flex-1 rounded-full ${
                index <= activeStep ? "bg-accent" : "bg-secondary"
              }`}
            />
          ))}
        </div>

        <h1 id="tutorial-title" className="text-2xl font-bold leading-tight text-foreground">
          {step.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {step.description}
        </p>
      </main>

      <footer className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Button type="button" variant="ghost" onClick={onClose}>
          {activeStep === 0 ? "Skip" : "Close"}
        </Button>
        <div className="flex items-center gap-2">
          {activeStep > 0 && (
            <Button
              type="button"
              variant="secondary"
              aria-label="Previous tutorial step"
              onClick={() => setActiveStep((current) => current - 1)}
            >
              <ChevronLeft aria-hidden="true" />
              Back
            </Button>
          )}
          <Button
            type="button"
            onClick={() => (isLastStep ? onClose() : setActiveStep((current) => current + 1))}
            className="bg-[image:var(--gradient-accent)] font-bold text-accent-foreground"
          >
            {isLastStep ? "Done" : "Next"}
            {!isLastStep && <ChevronRight aria-hidden="true" />}
          </Button>
        </div>
      </footer>
    </div>
  );
}