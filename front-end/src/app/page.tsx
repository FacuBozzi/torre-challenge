"use client";

import { FormEvent, ReactNode, useMemo, useState } from "react";
import {
  AnimatePresence,
  motion,
  type PanInfo,
  type Variants,
} from "framer-motion";

type ProficiencyLevel =
  | "no-experience-interested"
  | "novice"
  | "proficient"
  | "expert";

type SkillPreference = {
  id: string;
  text: string;
  proficiency: ProficiencyLevel;
};

type SearchFormState = {
  keywordTerm: string;
  keywordLocale: string;
  languageTerm: string;
  languageFluency: string;
  statusCode: string;
  skills: SkillPreference[];
};

type Stage = "preferences" | "deck";

type Opportunity = {
  id: string;
  objective: string;
  tagline?: string;
  organizations?: { name?: string }[];
  locations?: string[];
  remote?: boolean;
  place?: { remote?: boolean; location?: { id?: string }[] };
  commitment?: string;
  type?: string;
  status?: string;
  compensation?: {
    data?: {
      currency?: string;
      minAmount?: number;
      maxAmount?: number;
      periodicity?: string;
    };
  };
  skills?: { name: string; proficiency?: string }[];
  externalApplicationUrl?: string;
};

type TorreSearchResponse = {
  results?: Opportunity[];
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";
const dragThreshold = 120;

const proficiencyOptions: { label: string; value: ProficiencyLevel }[] = [
  { label: "Curious", value: "no-experience-interested" },
  { label: "Novice", value: "novice" },
  { label: "Proficient", value: "proficient" },
  { label: "Expert", value: "expert" },
];

const inputClasses =
  "w-full rounded-2xl border border-white/15 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/40";

const cardVariants: Variants = {
  enter: { opacity: 0, y: 50, scale: 0.95 },
  center: { opacity: 1, y: 0, scale: 1 },
  exit: (direction: "left" | "right") => {
    const isRight = direction === "right";
    return {
      opacity: 0,
      x: isRight ? 420 : -420,
      rotate: isRight ? 12 : -12,
    };
  },
};

const createSkillPreference = (
  text = "",
  proficiency: ProficiencyLevel = "proficient",
): SkillPreference => ({
  id: `skill-${Math.random().toString(36).slice(2, 9)}`,
  text,
  proficiency,
});

const defaultFormState: SearchFormState = {
  keywordTerm: "Designer",
  keywordLocale: "en",
  languageTerm: "English",
  languageFluency: "fully-fluent",
  statusCode: "open",
  skills: [
    createSkillPreference("Design systems", "expert"),
    createSkillPreference("Product design", "expert"),
  ],
};

const formatCurrency = (value: number, currencyCode = "USD"): string =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
  }).format(value);

const formatCompensation = (comp?: Opportunity["compensation"]): string => {
  const data = comp?.data;
  if (!data) {
    return "Not shared";
  }
  const { minAmount, maxAmount, currency = "USD", periodicity } = data;
  if (minAmount && maxAmount) {
    return `${formatCurrency(minAmount, currency)} - ${formatCurrency(maxAmount, currency)} ${
      periodicity ?? ""
    }`.trim();
  }
  if (minAmount || maxAmount) {
    const amount = minAmount ?? maxAmount ?? 0;
    return `${formatCurrency(amount, currency)} ${periodicity ?? ""}`.trim();
  }
  return "Not shared";
};

const humanizeCommitment = (value?: string) => {
  if (!value) return "Not specified";
  return value
    .split(/[\s-_]+/)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(" ");
};

export default function Home() {
  const [formState, setFormState] = useState<SearchFormState>(defaultFormState);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [liked, setLiked] = useState<Opportunity[]>([]);
  const [passed, setPassed] = useState<Opportunity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardExitDirection, setCardExitDirection] = useState<"left" | "right">(
    "right",
  );
  const [stage, setStage] = useState<Stage>("preferences");

  const currentOpportunity = opportunities[currentIndex];
  const deckProgress = opportunities.length
    ? Math.round((currentIndex / opportunities.length) * 100)
    : 0;
  const canAddSkill = formState.skills.length < 5;
  const deckStatusMessage = opportunities.length
    ? currentIndex < opportunities.length
      ? `Viewing ${currentIndex + 1} of ${opportunities.length} matches`
      : `You've reviewed all ${opportunities.length} matches`
    : "Run a search to populate the deck.";
  const topLiked = useMemo(() => liked.slice(-3).reverse(), [liked]);
  const selectableSkills = formState.skills.filter(
    (skill) => skill.text.trim().length > 0,
  );
  const showPreferences = stage === "preferences";
  const showDeck = stage === "deck";

  const handleFieldChange = <K extends keyof SearchFormState>(
    field: K,
    value: SearchFormState[K],
  ) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const handleSkillChange = (
    id: string,
    updates: Partial<Omit<SkillPreference, "id">>,
  ) => {
    setFormState((prev) => ({
      ...prev,
      skills: prev.skills.map((skill) =>
        skill.id === id ? { ...skill, ...updates } : skill,
      ),
    }));
  };

  const handleAddSkill = () => {
    if (!canAddSkill) return;
    setFormState((prev) => ({
      ...prev,
      skills: [...prev.skills, createSkillPreference()],
    }));
  };

  const handleRemoveSkill = (id: string) => {
    if (formState.skills.length === 1) return;
    setFormState((prev) => ({
      ...prev,
      skills: prev.skills.filter((skill) => skill.id !== id),
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const payload = {
        keywordTerm: formState.keywordTerm,
        keywordLocale: formState.keywordLocale,
        languageTerm: formState.languageTerm,
        languageFluency: formState.languageFluency,
        statusCode: formState.statusCode,
        skills: formState.skills.map(({ text, proficiency }) => ({
          text,
          proficiency,
        })),
      };

      const response = await fetch(`${API_BASE_URL}/api/opportunities/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to load opportunities.");
      }

      const data: TorreSearchResponse = await response.json();
      setOpportunities(data.results ?? []);
      setCurrentIndex(0);
      setLiked([]);
      setPassed([]);
      setStage("deck");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwipe = (direction: "left" | "right") => {
    if (!currentOpportunity) return;

    setCardExitDirection(direction);
    if (direction === "right") {
      if (currentOpportunity.externalApplicationUrl) {
        window.open(currentOpportunity.externalApplicationUrl, "_blank", "noopener,noreferrer");
      }
      setLiked((prev) => [...prev, currentOpportunity]);
    } else {
      setPassed((prev) => [...prev, currentOpportunity]);
    }

    setCurrentIndex((prev) => prev + 1);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (info.offset.x > dragThreshold) {
      handleSwipe("right");
      return;
    }

    if (info.offset.x < -dragThreshold) {
      handleSwipe("left");
    }
  };

  const resetDeck = () => {
    setCurrentIndex(0);
    setLiked([]);
    setPassed([]);
    setOpportunities([]);
    setStage("preferences");
  };

  const handleRefineFilters = () => {
    setStage("preferences");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white">
      <nav className="border-b border-white/10 bg-slate-950/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-lg font-semibold text-white">
              TL
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.4em] text-indigo-200">
                TorreLite
              </p>
              <p className="text-xs text-white/70">
                Designer opportunities, swipe-ready
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded-full border border-white/20 px-4 py-2 text-xs uppercase tracking-[0.3em] text-white/70">
              {stage === "preferences"
                ? "Step 1 · Preferences"
                : "Step 2 · Swipe deck"}
            </span>
            {stage === "deck" && (
              <button
                type="button"
                onClick={handleRefineFilters}
                className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white/80 transition hover:border-indigo-300 hover:text-white"
              >
                Refine filters
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-12">
        {showPreferences && (
          <div className="grid grid-cols-[minmax(0,420px)_minmax(0,1fr)] gap-10">
            <section className="space-y-6 rounded-[36px] border border-white/10 bg-white/5 p-8 shadow-2xl shadow-indigo-950/40 backdrop-blur-xl">
              <header className="space-y-4">
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-300">
                  Step 1
                </p>
                <h1 className="text-5xl font-semibold leading-tight text-white">
                  Dial in your Torre search recipe
                </h1>
                <p className="text-lg text-white/70">
                  Build the query that powers your TorreLite deck. Iterate on
                  your focus, hit &ldquo;Find matches&rdquo;, and we&rsquo;ll
                  switch you into swipe mode.
                </p>
              </header>
              <div className="rounded-[28px] border border-white/10 bg-black/30 px-6 py-5 text-sm text-white/70">
                <p className="font-semibold text-white">Desktop-first focus</p>
                <p className="mt-2">
                  TorreLite uses breathing room, layered glassmorphism, and
                  precise pointer gestures crafted for large screens.
                </p>
              </div>
              <div className="rounded-[28px] border border-white/10 bg-black/30 p-6">
                <p className="text-sm uppercase tracking-[0.4em] text-white/60">
                  Live telemetry
                </p>
                <div className="mt-4 grid gap-3 text-sm text-white/80">
                  <InfoRow label="Base keyword" value={formState.keywordTerm} />
                  <InfoRow
                    label="Language"
                    value={`${formState.languageTerm} (${formState.languageFluency})`}
                  />
                  <InfoRow
                    label="Signals"
                    value={`${formState.skills.length} skill tags`}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-[36px] border border-white/10 bg-slate-950/70 p-8 shadow-2xl shadow-indigo-950/40 backdrop-blur-xl">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-semibold text-white">
                    Preferences
                  </h2>
                  <p className="text-sm text-white/70">
                    These values flow straight into Torre&rsquo;s opportunity
                    search endpoint.
                  </p>
                </div>
                <span className="rounded-full border border-white/20 px-4 py-1 text-xs uppercase tracking-widest text-white/70">
                  Live preview
                </span>
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Role keyword">
                    <input
                      value={formState.keywordTerm}
                      onChange={(event) =>
                        handleFieldChange("keywordTerm", event.target.value)
                      }
                      className={inputClasses}
                      placeholder="Designer"
                      required
                    />
                  </Field>
                  <Field label="Keyword locale">
                    <input
                      value={formState.keywordLocale}
                      onChange={(event) =>
                        handleFieldChange("keywordLocale", event.target.value)
                      }
                      className={inputClasses}
                      placeholder="en"
                      required
                    />
                  </Field>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Language">
                    <input
                      value={formState.languageTerm}
                      onChange={(event) =>
                        handleFieldChange("languageTerm", event.target.value)
                      }
                      className={inputClasses}
                      placeholder="English"
                      required
                    />
                  </Field>
                  <Field label="Fluency">
                    <select
                      value={formState.languageFluency}
                      onChange={(event) =>
                        handleFieldChange("languageFluency", event.target.value)
                      }
                      className={inputClasses}
                    >
                      <option value="fully-fluent">Fully fluent</option>
                      <option value="conversational">Conversational</option>
                      <option value="basic">Basic</option>
                    </select>
                  </Field>
                </div>

                <Field label="Status">
                  <select
                    value={formState.statusCode}
                    onChange={(event) =>
                      handleFieldChange("statusCode", event.target.value)
                    }
                    className={inputClasses}
                  >
                    <option value="open">Open roles</option>
                    <option value="draft">Draft</option>
                    <option value="closed">Closed</option>
                  </select>
                </Field>

                <div className="space-y-4">
                  <div className="mt-5 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">
                      Skill &amp; role signals
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddSkill}
                      disabled={!canAddSkill}
                      className="text-sm font-medium text-indigo-300 hover:text-indigo-200 disabled:cursor-not-allowed disabled:text-white/30"
                    >
                      + Add skill
                    </button>
                  </div>
                  <div className="space-y-4">
                    {formState.skills.map((skill, index) => (
                      <div
                        key={skill.id}
                        className="rounded-2xl border border-white/10 bg-black/20 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm uppercase tracking-widest text-white/60">
                            Skill #{index + 1}
                          </p>
                          {formState.skills.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSkill(skill.id)}
                              className="text-xs text-white/60 hover:text-rose-400"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          <input
                            value={skill.text}
                            onChange={(event) =>
                              handleSkillChange(skill.id, {
                                text: event.target.value,
                              })
                            }
                            placeholder="Design systems"
                            className={inputClasses}
                            required
                          />
                          <select
                            value={skill.proficiency}
                            onChange={(event) =>
                              handleSkillChange(skill.id, {
                                proficiency: event.target
                                  .value as ProficiencyLevel,
                              })
                            }
                            className={inputClasses}
                          >
                            {proficiencyOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 py-4 text-lg font-semibold text-white shadow-xl shadow-indigo-900/40 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? "Fetching matches..." : "Find matches"}
                </button>
              </form>
            </section>
          </div>
        )}

        {showDeck && (
          <div className="grid grid-cols-[minmax(0,360px)_minmax(0,1fr)] gap-10">
            <section className="space-y-6 rounded-[36px] border border-white/10 bg-black/30 p-6 shadow-inner shadow-black/40 backdrop-blur">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm uppercase tracking-[0.4em] text-white/60">
                    Step 2
                  </p>
                  <h3 className="text-3xl font-semibold text-white">
                    Swipe the TorreLite deck
                  </h3>
                  <p className="mt-2 text-sm text-white/70">
                    Drag each opportunity card left or right. We count the
                    likes, the passes, and highlight the top picks.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <TrackerPill
                    label="Interested"
                    value={liked.length}
                    color="emerald"
                  />
                  <TrackerPill
                    label="Passed"
                    value={passed.length}
                    color="rose"
                  />
                </div>
              </div>

              <div className="rounded-[28px] border border-white/10 bg-slate-900/60 p-5">
                <p className="text-xs uppercase tracking-[0.4em] text-white/60">
                  Your filters
                </p>
                <div className="mt-4 space-y-3 text-sm text-white/80">
                  <InfoRow label="Keyword" value={formState.keywordTerm} />
                  <InfoRow
                    label="Language"
                    value={`${formState.languageTerm} · ${formState.languageFluency}`}
                  />
                  <div>
                    <span className="text-xs uppercase tracking-[0.3em] text-white/50">
                      Signals
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectableSkills.length ? (
                        selectableSkills.map((skill) => (
                          <span
                            key={skill.id}
                            className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/70"
                          >
                            {skill.text} ·{" "}
                            {skill.proficiency.replace(/-/g, " ")}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-white/60">
                          No skills selected
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[28px] border border-white/10 bg-slate-900/60 p-5">
                <p className="text-xs uppercase tracking-[0.4em] text-white/60">
                  Recent likes
                </p>
                <div className="mt-3 text-sm text-white/80">
                  {topLiked.length ? (
                    <ul className="space-y-2">
                      {topLiked.map((match) => (
                        <li key={match.id} className="flex items-center gap-2">
                          <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
                          <span>{match.objective}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No likes logged yet — start swiping.</p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={resetDeck}
                className="w-full rounded-2xl border border-white/20 py-3 text-sm font-medium text-white/70 transition hover:border-rose-300 hover:text-white"
              >
                Reset &amp; back to filters
              </button>
            </section>

            <section className="rounded-[36px] border border-white/10 bg-white/5 p-8 shadow-2xl shadow-indigo-950/30 backdrop-blur-xl">
              <div className="flex items-center justify-between gap-6">
                <div>
                  <p className="text-sm uppercase tracking-[0.4em] text-indigo-200">
                    Deck
                  </p>
                  <h2 className="text-3xl font-semibold text-white">
                    Opportunities
                  </h2>
                  <p className="text-sm text-white/70">{deckStatusMessage}</p>
                </div>
                <div className="hidden gap-3 lg:flex">
                  <button
                    type="button"
                    onClick={() => handleSwipe("left")}
                    disabled={!currentOpportunity}
                    className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/70 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwipe("right")}
                    disabled={!currentOpportunity}
                    className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/70 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Like
                  </button>
                </div>
              </div>

              <div className="mt-6 h-1.5 w-full rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-purple-500 to-pink-500 transition-all"
                  style={{ width: `${deckProgress}%` }}
                />
              </div>

              <div className="relative mt-8 min-h-[600px]">
                <AnimatePresence mode="wait" custom={cardExitDirection}>
                  {currentOpportunity && (
                    <motion.div
                      key={currentOpportunity.id}
                      variants={cardVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      custom={cardExitDirection}
                      transition={{ duration: 0.45, ease: "easeInOut" }}
                      drag="x"
                      dragElastic={0.9}
                      dragMomentum={false}
                      dragSnapToOrigin
                      onDragEnd={handleDragEnd}
                      className="absolute inset-0 cursor-grab active:cursor-grabbing"
                    >
                      <OpportunityCard opportunity={currentOpportunity} />
                    </motion.div>
                  )}
                </AnimatePresence>
                {!currentOpportunity && (
                  <div className="flex h-full flex-col items-center justify-center rounded-[28px] border border-dashed border-white/30 bg-black/20 text-center">
                    <p className="text-lg font-semibold text-white">
                      No active cards
                    </p>
                    <p className="mt-2 max-w-xs text-sm text-white/60">
                      Adjust your filters or run a new search to refresh the
                      deck.
                    </p>
                  </div>
                )}
              </div>

              {/*commented Pass/Like buttons*/}
              {/*<div className="mt-8 flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={() => handleSwipe("left")}
                  disabled={!currentOpportunity}
                  className="group flex h-20 w-20 items-center justify-center rounded-full border border-white/20 bg-black/30 text-rose-200 shadow-xl shadow-black/40 transition hover:border-rose-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden>
                    <path
                      d="M16 7L8 17M8 7l8 10"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwipe("right")}
                  disabled={!currentOpportunity}
                  className="group flex h-24 w-24 items-center justify-center rounded-full border-none bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-white shadow-[0_20px_50px_rgba(14,165,233,0.45)] transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden>
                    <path
                      d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.65-7 10-7 10z"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>*/}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="space-y-2 text-sm font-medium text-white/80">
    <span>{label}</span>
    {children}
  </label>
);

const TrackerPill = ({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "emerald" | "rose";
}) => {
  const colorClass =
    color === "emerald"
      ? "bg-emerald-500/20 text-emerald-200"
      : "bg-rose-500/20 text-rose-200";
  return (
    <span
      className={`flex min-w-[90px] flex-col rounded-2xl px-4 py-2 text-center text-sm ${colorClass}`}
    >
      <span className="text-xs uppercase tracking-widest">{label}</span>
      <span className="text-2xl font-semibold">{value}</span>
    </span>
  );
};

const OpportunityCard = ({ opportunity }: { opportunity: Opportunity }) => {
  const companyName =
    opportunity.organizations?.[0]?.name ?? "Confidential brand";
  const remoteFriendly =
    opportunity.place?.remote ?? opportunity.remote ?? false;
  const mappedLocations = opportunity.place?.location
    ?.map((place) => place.id)
    .filter((loc): loc is string => Boolean(loc));
  const locationFallback = mappedLocations?.length
    ? mappedLocations.join(", ")
    : remoteFriendly
      ? "Remote friendly"
      : "Flexible";
  const locationLabel = opportunity.locations?.length
    ? opportunity.locations.join(", ")
    : locationFallback;
  const topSkills = opportunity.skills?.slice(0, 6) ?? [];

  return (
    <div className="flex h-full flex-col justify-between rounded-[28px] border border-white/10 bg-gradient-to-br from-slate-900/80 via-slate-900/60 to-slate-900/40 p-8 shadow-2xl shadow-black/60">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-sm text-white/70">
          <span className="rounded-full border border-white/20 px-3 py-1">
            Status: {opportunity.status ?? "open"}
          </span>
          <span className="rounded-full border border-white/20 px-3 py-1">
            {remoteFriendly ? "Remote friendly" : "On-site / hybrid"}
          </span>
        </div>
        <h3 className="text-3xl font-semibold text-white">
          {opportunity.objective}
        </h3>
        {opportunity.tagline && (
          <p className="text-lg text-white/70">{opportunity.tagline}</p>
        )}

        <div className="grid gap-4 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/80">
          <InfoRow label="Company" value={companyName} />
          <InfoRow label="Location" value={locationLabel} />
          <InfoRow
            label="Commitment"
            value={humanizeCommitment(
              opportunity.commitment ?? opportunity.type,
            )}
          />
          <InfoRow
            label="Compensation"
            value={formatCompensation(opportunity.compensation)}
          />
        </div>

        {topSkills.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-white/60">
              Highlighted skills
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {topSkills.map((skill) => (
                <span
                  key={skill.name}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-sm text-white/80"
                >
                  {skill.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* commented "View full description" button */}
      {/*{opportunity.externalApplicationUrl && (
        <a
          href={opportunity.externalApplicationUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex items-center justify-center rounded-2xl bg-white/90 py-3 text-center text-sm font-semibold text-slate-900 transition hover:bg-white"
        >
          View full description
        </a>
      )}*/}
    </div>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-1">
    <span className="text-xs uppercase tracking-[0.3em] text-white/50">
      {label}
    </span>
    <span className="text-base text-white">{value}</span>
  </div>
);
