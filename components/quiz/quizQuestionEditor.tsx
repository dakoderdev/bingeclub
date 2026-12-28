"use client";
import { useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { run } from "@/utils/data/run";
import type { QuizQuestion, Text } from "@/utils/quiz";
import type { Suggestion } from "@/utils/quiz/suggestionFile";
import { suggestQuestion } from "@/utils/quiz/suggestions";

type Props = { showId: number; number: number; question: QuizQuestion; image: string; saved: Suggestion | null; readOnly: boolean };

const FIELD = "w-full rounded-md border border-transparent bg-transparent px-2 py-1 transition-colors hover:border-white/20 focus:border-accent focus:bg-neutral-900 focus:outline-none read-only:pointer-events-none";
const NAMES = { en: "English", es: "Spanish" };

function Wording({ language, number, value, original, readOnly, onChange }: { language: "en" | "es"; number: number; value: Text; original: Text; readOnly: boolean; onChange: (value: Text) => void }) {
  const label = `Question ${number.toString()}, ${NAMES[language]}`;
  const changed = (now: string, before: string) => (now === before ? "" : "underline decoration-accent decoration-dotted underline-offset-4");
  return (
    <div lang={language} className="min-w-0">
      <textarea aria-label={label} rows={1} maxLength={500} readOnly={readOnly} value={value.prompt} onChange={(e) => onChange({ ...value, prompt: e.target.value })} className={`${FIELD} field-sizing-content resize-none font-medium ${changed(value.prompt, original.prompt)}`} />
      <ul className="mt-1 text-sm text-white/60">
        {value.options.map((option, index) => (
          <li key={index} className={`flex items-center gap-1 ${index === 0 ? "text-accent" : ""}`}>
            <span className="w-4 shrink-0">{index === 0 && <Check size={14} aria-hidden="true" />}</span>
            <input aria-label={`${label}, ${index === 0 ? "right answer" : `wrong answer ${index.toString()}`}`} maxLength={500} readOnly={readOnly} value={option} onChange={(e) => onChange({ ...value, options: value.options.with(index, e.target.value) })} className={`${FIELD} ${changed(option, original.options[index])}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A question whose words can be changed in place. Changes are saved as a suggestion, not to the quiz. */
export default function QuizQuestionEditor({ showId, number, question, image, saved, readOnly }: Props) {
  const original: Suggestion = { en: question.en, es: question.es, note: "" };
  const [draft, setDraft] = useState(saved ?? original);
  const [stored, setStored] = useState(saved ?? original);
  const [failed, setFailed] = useState(false);
  const same = (a: Suggestion, b: Suggestion) => JSON.stringify([a.en.prompt, a.en.options, a.es.prompt, a.es.options, a.note]) === JSON.stringify([b.en.prompt, b.en.options, b.es.prompt, b.es.options, b.note]);
  const suggested = !same(draft, original);

  async function save(next: Suggestion) {
    if (same(next, stored)) return;
    const result = await run(() => suggestQuestion(showId, question.id, same(next, original) ? null : next));
    setFailed(!result.ok);
    if (result.ok) setStored(next);
  }

  // Episode titles are the same in both languages, so a still is edited once.
  const isStill = question.level === "still";
  const languages = !isStill ? (["en", "es"] as const) : (["en"] as const);

  return (
    <li onBlur={() => void save(draft)} className="grid gap-x-6 gap-y-4 border-b border-white/10 py-5 sm:grid-cols-[3rem_1fr_1fr]">
      <div className="text-sm text-white/55"><span className={`block text-xl font-semibold tabular-nums ${suggested ? "text-accent" : "text-foreground"}`}>{number}</span>S{question.season}</div>
      {isStill && <div className="film-still relative aspect-video overflow-hidden rounded-lg"><Image src={image} alt="" fill sizes="(min-width: 640px) 450px, 100vw" className="object-cover" /></div>}
      {languages.map((language) => (
        <Wording key={language} language={language} number={number} value={draft[language]} original={original[language]} readOnly={readOnly} onChange={(value) => setDraft({ ...draft, [language]: value })} />
      ))}
      {!isStill && (
        <figure className="flex items-end gap-3 text-sm text-white/55 sm:col-span-2 sm:col-start-2">
          <div className="relative aspect-video w-56 shrink-0 overflow-hidden rounded-lg bg-neutral-900"><Image src={image} alt="" fill sizes="224px" className={question.portrait ? "object-contain" : "object-cover"} /></div>
          <figcaption>Shown with the question</figcaption>
        </figure>
      )}
      {!readOnly && (
        <div className="flex items-start gap-4 sm:col-span-2 sm:col-start-2">
          <textarea aria-label={`Note about question ${number.toString()}`} placeholder="Add a note…" rows={1} maxLength={500} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} className={`${FIELD} field-sizing-content resize-none text-sm placeholder:text-white/50`} />
          <p role="status" className={`shrink-0 py-1 text-sm ${failed ? "text-red-300" : "text-white/55"}`}>{failed ? "Couldn't save" : !same(draft, stored) ? "Not saved yet" : suggested && "Saved"}</p>
          {suggested && <button type="button" onClick={() => { setDraft(original); void save(original); }} className="shrink-0 py-1 text-sm text-white/60 transition-colors hover:text-foreground">Undo changes</button>}
        </div>
      )}
    </li>
  );
}
