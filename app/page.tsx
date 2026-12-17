"use client";

import { useState, type KeyboardEvent, type SubmitEvent } from "react";
import type { Difficulty, Quiz } from "./api/quiz/route";

const SUGGESTIONS = [
  "Би Claude-ийг ихэвчлэн код бичихэд ашигладаг",
  "Зөвхөн хэцүү асуулт, 10 ширхэг",
  "Projects болон Memory-д төвлөрөөрэй",
  "Промпт бичих чадварыг минь шалга",
  "Би маркетингийн ажилтан",
];
const LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];

const DIFFICULTY: Record<Difficulty, { label: string; weight: number; className: string }> = {
  easy: { label: "Хялбар", weight: 1, className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300" },
  medium: { label: "Дунд", weight: 2, className: "border-amber-400/30 bg-amber-400/10 text-amber-300" },
  hard: { label: "Хэцүү", weight: 3, className: "border-rose-400/30 bg-rose-400/10 text-rose-300" },
};

function levelFor(pct: number) {
  if (pct >= 0.9) return { name: "Мастер", note: "Claude-ийн боломжуудыг бүрэн эзэмшсэн байна." };
  if (pct >= 0.7) return { name: "Ахисан түвшин", note: "Ихэнх боломжийг зөв ашиглаж чаддаг. Нарийн хэсгүүдээ сайжруулаарай." };
  if (pct >= 0.4) return { name: "Дунд түвшин", note: "Үндсэн боломжуудыг мэддэг ч илүү ихийг гаргаж авах боломжтой." };
  return { name: "Эхлэгч", note: "Тайлбаруудыг уншаад дахин оролдоорой. Хурдан ахина!" };
}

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
    if (loading) return;
    setTopic(value);
    setLoading(true);
    setError(null);
    reset();
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: value }),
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

  function onSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    generate(topic);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      generate(topic);
    }
  }

  const total = quiz?.questions.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const score = quiz ? quiz.questions.filter((q, i) => answers[i] === q.answerIndex).length : 0;

  const weightOf = (d: Difficulty) => DIFFICULTY[d]?.weight ?? 1;
  const maxPoints = quiz ? quiz.questions.reduce((s, q) => s + weightOf(q.difficulty), 0) : 0;
  const points = quiz
    ? quiz.questions.reduce((s, q, i) => s + (answers[i] === q.answerIndex ? weightOf(q.difficulty) : 0), 0)
    : 0;
  const pct = maxPoints ? points / maxPoints : 0;
  const level = levelFor(pct);
  const breakdown = (Object.keys(DIFFICULTY) as Difficulty[])
    .map((d) => {
      const idx = quiz?.questions.map((q, i) => (q.difficulty === d ? i : -1)).filter((i) => i >= 0) ?? [];
      const correct = idx.filter((i) => answers[i] === quiz!.questions[i].answerIndex).length;
      return { d, total: idx.length, correct };
    })
    .filter((b) => b.total > 0);
  const q = quiz?.questions[current];
  const picked = answers[current];
  const answered = picked !== undefined;
  const isLast = current === total - 1;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col px-5 py-16 sm:py-24">
      {/* Гарчиг */}
      <header className="mb-10 text-center">
        <h1 className="bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-5xl">
          Claude-ийг хэр сайн эзэмшсэнээ шалга.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-zinc-400">
          Хялбар, дунд, хэцүү асуултаар таны Claude ашиглах чадварыг үнэлнэ. Тусгай хүсэлтээ бичих эсвэл хоосон орхиорой.
        </p>
      </header>

      {/* Оролт */}
      <form onSubmit={onSubmit} className="group relative">
        <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-violet-500/60 via-fuchsia-500/40 to-sky-500/60 opacity-40 blur transition group-focus-within:opacity-80" />
        <div className="relative flex items-end gap-2 rounded-2xl border border-white/10 bg-zinc-900/80 p-2 backdrop-blur-xl">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Тусгай хүсэлт (заавал биш): ж.нь «Би судлаач, Research болон файл шинжилгээнд төвлөрсөн 8 асуулт»"
            maxLength={1000}
            rows={2}
            className="min-h-[3.25rem] min-w-0 flex-1 resize-none bg-transparent px-3 py-3 text-base text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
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
              onClick={() => setTopic(s)}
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
            <div className="flex items-center gap-3">
              <p className="text-xs font-medium uppercase tracking-widest text-violet-300/80">
                Асуулт {current + 1}
              </p>
              {DIFFICULTY[q.difficulty] && (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${DIFFICULTY[q.difficulty].className}`}
                >
                  {DIFFICULTY[q.difficulty].label}
                </span>
              )}
            </div>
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
          <p className="text-sm uppercase tracking-widest text-zinc-400">Таны түвшин</p>
          <p className="mt-2 text-4xl font-semibold tracking-tight text-white sm:text-5xl">{level.name}</p>
          <p className="mt-3 text-zinc-300">
            {score}/{total} зөв · жигнэсэн оноо {Math.round(pct * 100)}%
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-400">{level.note}</p>

          <div className="mx-auto mt-6 grid max-w-md gap-2 sm:grid-cols-3">
            {breakdown.map((b) => (
              <div key={b.d} className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${DIFFICULTY[b.d].className}`}
                >
                  {DIFFICULTY[b.d].label}
                </span>
                <p className="mt-2 font-mono text-lg text-white">
                  {b.correct}/{b.total}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => generate(topic)}
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200"
            >
              Шинэ сорил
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
              Шинэ хүсэлт
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
