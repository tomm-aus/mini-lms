import {
  AtomIcon,
  BookOpenIcon,
  LightbulbIcon,
  PencilRulerIcon,
  SigmaIcon,
} from "lucide-react";

/** Decorative study artwork. The parent must be relative and hide overflow. */
export function StudyBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute -top-16 -right-10 size-40 sm:size-56 rounded-full rounded-bl-none bg-brand-blue/60" />
      <div className="absolute right-32 -bottom-24 size-44 rounded-full rounded-tr-none bg-white/5" />
      <AtomIcon className="absolute top-4 right-5 size-12 sm:top-6 sm:right-8 sm:size-20 rotate-12 text-white/25" />
      <BookOpenIcon className="absolute right-36 bottom-5 size-14 -rotate-6 text-white/15" />
      <LightbulbIcon className="absolute top-5 right-40 size-10 max-sm:hidden rotate-12 text-cta/50" />
      <PencilRulerIcon className="absolute right-6 bottom-6 size-10 -rotate-12 text-white/20" />
      <SigmaIcon className="absolute right-64 bottom-10 size-8 max-sm:hidden rotate-6 text-white/10" />
    </div>
  );
}
