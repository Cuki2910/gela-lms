"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Flashcard = {
  english: string;
  vietnamese: string;
  meaning: string;
  image: string;
  border: string;
  tint: string;
};

const FLASHCARDS: Flashcard[] = [
  {
    english: "Wake up",
    vietnamese: "Thức dậy",
    meaning: "Open your eyes and get out of bed in the morning.",
    image: "⏰",
    border: "#ffd101",
    tint: "#fff8cf",
  },
  {
    english: "Get dressed",
    vietnamese: "Mặc quần áo",
    meaning: "Put on clothes before going out.",
    image: "👕",
    border: "#72bf44",
    tint: "#e8f5e1",
  },
  {
    english: "Have lunch",
    vietnamese: "Ăn trưa",
    meaning: "Eat food in the middle of the day.",
    image: "🍱",
    border: "#38bdf8",
    tint: "#e0f2fe",
  },
  {
    english: "Do homework",
    vietnamese: "Làm bài tập",
    meaning: "Finish school exercises at home.",
    image: "📝",
    border: "#fb7185",
    tint: "#ffe4e6",
  },
];

export default function VocabularyFlashcards() {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const active = FLASHCARDS[index];

  const goTo = (nextIndex: number) => {
    setIndex((nextIndex + FLASHCARDS.length) % FLASHCARDS.length);
    setFlipped(false);
  };

  return (
    <section className="space-y-5" aria-label="Vocabulary flashcards">
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          aria-label="Previous flashcard"
          onClick={() => goTo(index - 1)}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#72bf44]/35"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          aria-pressed={flipped}
          onClick={() => setFlipped((current) => !current)}
          className="group h-[26rem] w-full max-w-sm rounded-[2rem] outline-none [perspective:1200px] focus-visible:ring-4 focus-visible:ring-[#72bf44]/35"
        >
          <span
            className="relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] group-hover:-translate-y-1"
            style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
          >
            <span
              className="absolute inset-0 flex flex-col overflow-hidden rounded-[2rem] border-[12px] bg-white p-5 shadow-xl shadow-slate-950/10 [backface-visibility:hidden]"
              style={{ borderColor: active.border }}
            >
              <span
                className="grid flex-1 place-items-center rounded-[1.25rem] text-8xl"
                style={{ backgroundColor: active.tint }}
                aria-hidden="true"
              >
                {active.image}
              </span>
              <span className="mx-auto mt-5 h-0.5 w-24 rounded-full bg-slate-300" />
              <span className="mt-4 text-center text-4xl font-black text-slate-900">
                {active.english}
              </span>
            </span>

            <span
              className="absolute inset-0 flex flex-col justify-center rounded-[2rem] border-[12px] bg-white p-8 text-center shadow-xl shadow-slate-950/10 [backface-visibility:hidden] [transform:rotateY(180deg)]"
              style={{ borderColor: active.border }}
            >
              <span className="text-sm font-black uppercase tracking-wider text-[#72bf44]">
                Tiếng Việt
              </span>
              <span className="mt-3 text-4xl font-black text-slate-900">
                {active.vietnamese}
              </span>
              <span className="mx-auto my-5 h-0.5 w-24 rounded-full bg-slate-200" />
              <span className="text-lg font-semibold leading-8 text-slate-600">
                {active.meaning}
              </span>
            </span>
          </span>
        </button>

        <button
          type="button"
          aria-label="Next flashcard"
          onClick={() => goTo(index + 1)}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#72bf44]/35"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center justify-center gap-2" aria-label="Flashcard navigation">
        {FLASHCARDS.map((card, cardIndex) => (
          <button
            key={card.english}
            type="button"
            aria-label={`Go to ${card.english}`}
            aria-current={cardIndex === index ? "true" : undefined}
            onClick={() => goTo(cardIndex)}
            className={`h-2.5 rounded-full transition-all ${
              cardIndex === index ? "w-8 bg-[#72bf44]" : "w-2.5 bg-slate-300 hover:bg-slate-400"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
