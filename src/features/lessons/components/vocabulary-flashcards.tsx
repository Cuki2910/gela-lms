'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

type Card = {
  id: string;
  imageFileId: string | null;
  english: string;
  vietnamese: string;
  meaning: string;
};

export default function VocabularyFlashcards({
  cards,
  locale,
}: {
  cards: Card[];
  locale: string;
}) {
  const isEnglish = locale.startsWith('en');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const activeCard = cards[index];

  const copy = isEnglish ? {
    section: 'Vocabulary flashcards',
    previous: 'Previous flashcard',
    next: 'Next flashcard',
    vietnamese: 'Vietnamese',
    navigation: 'Flashcard navigation',
    goTo: 'Go to',
    flipHint: 'Select the card to reveal the answer',
  } : {
    section: 'Thẻ từ vựng',
    previous: 'Thẻ trước',
    next: 'Thẻ tiếp theo',
    vietnamese: 'Tiếng Việt',
    navigation: 'Điều hướng thẻ từ vựng',
    goTo: 'Đi tới',
    flipHint: 'Chọn thẻ để xem đáp án',
  };

  if (!activeCard) return null;

  const goTo = (nextIndex: number) => {
    setIndex((nextIndex + cards.length) % cards.length);
    setFlipped(false);
  };

  return (
    <section className="space-y-5" aria-label={copy.section}>
      <p className="text-center text-sm font-bold text-slate-400">{copy.flipHint}</p>
      <div className="flex items-center justify-center gap-2 sm:gap-4">
        <button
          type="button"
          aria-label={copy.previous}
          onClick={() => goTo(index - 1)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/35 sm:h-12 sm:w-12"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          aria-pressed={flipped}
          onClick={() => setFlipped((current) => !current)}
          className="group h-[25rem] w-full max-w-sm rounded-[2rem] outline-none [perspective:1200px] focus-visible:ring-4 focus-visible:ring-gela-green/35 motion-reduce:[perspective:none]"
        >
          <span
            className="relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none"
            style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
          >
            <span className="absolute inset-0 flex flex-col overflow-hidden rounded-[2rem] border-[10px] border-gela-green bg-white p-5 shadow-xl [backface-visibility:hidden]">
              {activeCard.imageFileId ? (
                <>
                  <span className="relative grid flex-1 place-items-center overflow-hidden rounded-[1.25rem] bg-[#e8f5e1]">
                    <Image
                      unoptimized
                      fill
                      sizes="(max-width: 640px) 70vw, 384px"
                      src={`/api/files/${activeCard.imageFileId}`}
                      alt=""
                      className="object-contain p-3"
                    />
                  </span>
                  <span className="mt-5 text-center text-4xl font-black text-slate-900">
                    {activeCard.english}
                  </span>
                </>
              ) : (
                <span className="grid h-full place-items-center px-4">
                  <span className="text-center text-4xl font-black text-slate-900 sm:text-5xl">
                    {activeCard.english}
                  </span>
                </span>
              )}
            </span>

            <span className="absolute inset-0 flex flex-col justify-center rounded-[2rem] border-[10px] border-gela-gold bg-white p-8 text-center shadow-xl [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <span className="text-sm font-black uppercase tracking-wider text-gela-green-dark">
                {copy.vietnamese}
              </span>
              <span className="mt-3 text-4xl font-black text-slate-900">
                {activeCard.vietnamese}
              </span>
              <span className="mx-auto my-5 h-0.5 w-24 rounded-full bg-slate-200" />
              <span className="text-lg font-semibold leading-8 text-slate-600">
                {activeCard.meaning}
              </span>
            </span>
          </span>
        </button>

        <button
          type="button"
          aria-label={copy.next}
          onClick={() => goTo(index + 1)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/35 sm:h-12 sm:w-12"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center justify-center gap-2" aria-label={copy.navigation}>
        {cards.map((card, cardIndex) => (
          <button
            key={card.id}
            type="button"
            aria-label={`${copy.goTo} ${card.english}`}
            aria-current={cardIndex === index ? 'true' : undefined}
            onClick={() => goTo(cardIndex)}
            className={`h-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/35 ${
              cardIndex === index
                ? 'w-8 bg-gela-green'
                : 'w-2.5 bg-slate-300 hover:bg-slate-400'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
