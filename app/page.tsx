"use client";

import { useState, type FormEvent } from "react";
import type { Quiz } from "./api/quiz/route";

const SUGGESTIONS = ["Монголын эзэнт гүрэн", "Хар нүх", "JavaScript", "Хөлбөмбөг", "Фотосинтез"];
const LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];

export default function Home() {
  const [topic, setTopic] = useState("");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [current, setCurrent] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setQuiz(null);
    setAnswers({});
    setCurrent(0);
    setShowResult(false);
  }

  async function generate(t: string) {
    const value = t.trim();
    if (!value || loading) return;
    setTopic(value);
    setLoading(true);
    setError(null);
    reset();
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Алдаа гарлаа.");
      setQuiz(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    generate(topic);
  }

  const total = quiz?.questions.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const score = quiz ? quiz.questions.filter((q, i) => answers[i] === q.answerIndex).length : 0;
  const q = quiz?.questions[current];
  const picked = answers[current];
  const answered = picked !== undefined;
  const isLast = current === total - 1;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col px-5 py-16 sm:py-24">
      {/* Гарчиг */}
      <header className="mb-10 text-center">
        <h1 className="bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-5xl">
          Дурын сэдвээр өөрийгөө шалга.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-zinc-400">
          Сэдвээ бичээд хэдхэн секундэд шинэ сорил аваарай.
        </p>
      </header>

      {/* Оролт */}
      <form onSubmit={onSubmit} className="group relative">
        <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-violet-500/60 via-fuchsia-500/40 to-sky-500/60 opacity-40 blur transition group-focus-within:opacity-80" />
        <div className="relative flex items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900/80 p-2 backdrop-blur-xl">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="ж.нь: Францын хувьсгал"
            maxLength={200}
            className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !topic.trim()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-zinc-900" />
                Үүсгэж байна
              </>
            ) : (
              <>Үүсгэх →</>
            )}
          </button>
        </div>
      </form>

      {!quiz && !loading && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => generate(s)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-zinc-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="animate-fade-up mt-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Ачаалж байх үеийн карт */}
      {loading && (
        <div className="mt-10 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03] p-6">
          <div className="h-3 w-24 rounded bg-white/10" />
          <div className="mt-4 h-5 w-3/4 rounded bg-white/10" />
          <div className="mt-6 space-y-2">
            {[0, 1, 2, 3].map((j) => (
              <div key={j} className="h-12 rounded-xl bg-white/5" />
            ))}
          </div>
        </div>
      )}

      {/* Асуултын карт */}
      {quiz && q && !showResult && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="truncate text-sm font-medium text-zinc-300">{quiz.title}</h2>
            <span className="shrink-0 font-mono text-sm text-zinc-500">
              {current + 1}/{total}
            </span>
          </div>

          {/* Алхамын заагч */}
          <div className="mb-5 flex gap-1.5">
            {quiz.questions.map((qq, i) => {
              const a = answers[i];
              const color =
                a === undefined
                  ? i === current
                    ? "bg-white/60"
                    : "bg-white/10"
                  : a === qq.answerIndex
                    ? "bg-emerald-400"
                    : "bg-red-400";
              return (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  aria-label={`${i + 1}-р асуулт`}
                  className={`h-1.5 flex-1 rounded-full transition ${color}`}
                />
              );
            })}
          </div>

          <article
            key={current}
            className="animate-fade-up rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8"
          >
            <p className="text-xs font-medium uppercase tracking-widest text-violet-300/80">
              Асуулт {current + 1}
            </p>
            <h3 className="mt-2 text-xl font-medium leading-snug text-white">{q.question}</h3>

            <div className="mt-6 space-y-2">
              {q.options.map((opt, oi) => {
                const isCorrect = oi === q.answerIndex;
                const isPicked = oi === picked;
                let style =
                  "border-white/10 bg-white/[0.02] hover:border-violet-400/50 hover:bg-violet-400/5";
                if (answered) {
                  if (isCorrect) style = "border-emerald-400/50 bg-emerald-400/10 text-emerald-100";
                  else if (isPicked) style = "border-red-400/50 bg-red-400/10 text-red-100";
                  else style = "border-white/5 bg-transparent opacity-50";
                }
                return (
                  <button
                    key={oi}
                    disabled={answered}
                    onClick={() => setAnswers((a) => ({ ...a, [current]: oi }))}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition ${style} disabled:cursor-default`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs ${
                        answered && isCorrect
                          ? "bg-emerald-400 text-zinc-900"
                          : answered && isPicked
                            ? "bg-red-400 text-zinc-900"
                            : "bg-white/10 text-zinc-300"
                      }`}
                    >
                      {answered && isCorrect ? "✓" : answered && isPicked ? "✕" : LETTERS[oi]}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>

            {answered && (
              <p className="animate-fade-up mt-5 rounded-xl border border-white/5 bg-black/20 px-4 py-3 text-sm leading-relaxed text-zinc-400">
                <span className={picked === q.answerIndex ? "text-emerald-300" : "text-red-300"}>
                  {picked === q.answerIndex ? "Зөв! " : "Буруу. "}
                </span>
                {q.explanation}
              </p>
            )}

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                onClick={() => setCurrent((c) => c - 1)}
                disabled={current === 0}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/10 disabled:invisible"
              >
                ← Өмнөх
              </button>
              {isLast ? (
                <button
                  onClick={() => setShowResult(true)}
                  disabled={answeredCount < total}
                  className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Дүнгээ харах
                </button>
              ) : (
                <button
                  onClick={() => setCurrent((c) => c + 1)}
                  disabled={!answered}
                  className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Дараах →
                </button>
              )}
            </div>
          </article>
        </section>
      )}

      {/* Дүн */}
      {quiz && showResult && (
        <div className="animate-fade-up mt-10 rounded-2xl border border-white/10 bg-gradient-to-br from-violet-500/20 via-fuchsia-500/10 to-sky-500/20 p-8 text-center">
          <p className="text-sm uppercase tracking-widest text-zinc-400">Таны оноо</p>
          <p className="mt-2 text-6xl font-semibold tracking-tight text-white">
            {score}
            <span className="text-3xl text-zinc-500">/{total}</span>
          </p>
          <p className="mt-2 text-zinc-300">
            {score === total ? "Төгс гүйцэтгэл! 🎉" : score >= total / 2 ? "Сайн байна!" : "Дахин хичээгээрэй!"}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => generate(topic)}
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200"
            >
              Энэ сэдвээр шинэ сорил
            </button>
            <button
              onClick={() => {
                setShowResult(false);
                setCurrent(0);
              }}
              className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Хариултаа харах
            </button>
            <button
              onClick={() => {
                reset();
                setTopic("");
              }}
              className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Өөр сэдэв
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
