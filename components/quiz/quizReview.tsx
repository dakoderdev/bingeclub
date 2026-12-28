import QuizQuestionEditor from "@/components/quiz/quizQuestionEditor";
import { inLanguage, type QuizQuestion } from "@/utils/quiz";
import { canSuggest, readSuggestions } from "@/utils/quiz/suggestionFile";

const LEVELS = [["opener", "Openers, always the first three"], ["medium", "Medium"], ["still", "Stills"], ["fandom", "Behind the scenes"], ["hard", "Hard"]] as const;

/** DRAFT, for whoever checks the questions: every one with its answer, in both languages, open to suggestions. Not translated on purpose. */
export default async function QuizReview({ showId, questions }: { showId: number; questions: QuizQuestion[] }) {
  const suggestions = await readSuggestions(showId);
  const numbered = LEVELS.flatMap(([level]) => questions.filter((q) => q.level === level));
  return (
    <div className="mx-auto w-full max-w-5xl">
      <h1 className="text-4xl font-semibold tracking-tighter sm:text-5xl">All {questions.length} questions</h1>
      <p className="mt-2 max-w-prose text-white/60">
        The ticked answer is the right one. Players see the options shuffled.{" "}
        {canSuggest && "Click any text to change it, or leave a note. It saves when you click away. The quiz itself stays the same until your suggestions are applied."}
      </p>
      {LEVELS.map(([level, title]) => (
        <section key={level} aria-labelledby={`level-${level}`} className="mt-10">
          <h2 id={`level-${level}`} className="border-b border-white/10 pb-2 text-2xl font-semibold tracking-tight">{title}</h2>
          <ol>
            {numbered.filter((q) => q.level === level).map((q) => {
              const { image } = inLanguage([q], "en")[0];
              // Starts over when the question itself changes.
              return <QuizQuestionEditor key={JSON.stringify(q)} showId={showId} number={numbered.indexOf(q) + 1} question={q} image={image} saved={suggestions[q.id] ?? null} readOnly={!canSuggest} />;
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
