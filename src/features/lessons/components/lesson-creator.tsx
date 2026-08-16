'use client';

import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Layers3,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState, useTransition } from 'react';

import { createLessonAction } from '@/features/courses/actions';
import { MAX_FLASHCARD_IMAGE_BYTES } from '@/features/lessons/image-validation';

type Props = {
  courseId: string;
  sectionId: string;
  sectionTitle: string;
  groups: { id: string; name: string }[];
  locale: string;
  embedded?: boolean;
  compact?: boolean;
  onCreated?: () => void;
};

type DraftCard = {
  id: string;
  english: string;
  vietnamese: string;
  meaning: string;
  file?: File;
};

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-gela-green focus:ring-4 focus:ring-gela-green/15';

function createDraftCard(): DraftCard {
  return {
    id: crypto.randomUUID(),
    english: '',
    vietnamese: '',
    meaning: '',
  };
}

export function LessonCreator({
  courseId,
  sectionId,
  sectionTitle,
  groups,
  locale,
  embedded = false,
  compact = false,
  onCreated,
}: Props) {
  const isEnglish = locale.startsWith('en');
  const [open, setOpen] = useState(embedded);
  const [kind, setKind] = useState<'standard' | 'flashcard'>('standard');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [estimatedTime, setEstimatedTime] = useState('');
  const [groupId, setGroupId] = useState('');
  const [publishNow, setPublishNow] = useState(true);
  const [cards, setCards] = useState<DraftCard[]>([createDraftCard()]);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  const copy = isEnglish ? {
    trigger: 'Add a lesson to this section',
    title: 'Add a lesson',
    close: 'Close',
    standard: 'Standard lesson',
    standardHint: 'Video, notes, and estimated study time',
    flashcard: 'Vocabulary flashcards',
    flashcardHint: 'Interactive English–Vietnamese cards',
    lessonTitle: 'Lesson title',
    description: 'Short description',
    audience: 'Audience',
    allStudents: 'All students',
    video: 'Video URL',
    notes: 'Lesson notes',
    minutes: 'Estimated minutes',
    card: 'Card',
    english: 'English',
    vietnamese: 'Vietnamese',
    meaning: 'Meaning or usage note',
    image: 'Optional image',
    removeImage: 'Remove image',
    preview: 'Interactive preview',
    flip: 'Flip card',
    front: 'Front',
    back: 'Back',
    addCard: 'Add card',
    moveUp: 'Move card up',
    moveDown: 'Move card down',
    removeCard: 'Remove card',
    publish: 'Publish for students now',
    create: 'Create lesson',
    creating: 'Creating…',
    error: 'Could not create the lesson. Your work is still here.',
    titleRequired: 'Enter a lesson title with at least 3 characters.',
    cardsRequired: 'Complete the English, Vietnamese, and meaning fields on every card.',
    imageError: 'Images must be JPEG, PNG, or WebP and no larger than 5 MB.',
    discard: 'Discard this lesson?',
  } : {
    trigger: 'Thêm bài học vào phần này',
    title: 'Thêm bài học',
    close: 'Đóng',
    standard: 'Bài học thường',
    standardHint: 'Video, ghi chú và thời lượng học dự kiến',
    flashcard: 'Thẻ từ vựng',
    flashcardHint: 'Thẻ tương tác Anh–Việt',
    lessonTitle: 'Tên bài học',
    description: 'Mô tả ngắn',
    audience: 'Đối tượng học',
    allStudents: 'Tất cả học sinh',
    video: 'Đường dẫn video',
    notes: 'Ghi chú bài học',
    minutes: 'Số phút dự kiến',
    card: 'Thẻ',
    english: 'Tiếng Anh',
    vietnamese: 'Tiếng Việt',
    meaning: 'Ý nghĩa hoặc cách dùng',
    image: 'Hình ảnh không bắt buộc',
    removeImage: 'Xóa hình ảnh',
    preview: 'Xem trước tương tác',
    flip: 'Lật thẻ',
    front: 'Mặt trước',
    back: 'Mặt sau',
    addCard: 'Thêm thẻ',
    moveUp: 'Đưa thẻ lên',
    moveDown: 'Đưa thẻ xuống',
    removeCard: 'Xóa thẻ',
    publish: 'Hiển thị ngay cho học sinh',
    create: 'Tạo bài học',
    creating: 'Đang tạo…',
    error: 'Chưa tạo được bài học. Nội dung vẫn được giữ; hãy thử lại.',
    titleRequired: 'Nhập tên bài học có ít nhất 3 ký tự.',
    cardsRequired: 'Điền đủ Tiếng Anh, Tiếng Việt và ý nghĩa cho tất cả thẻ.',
    imageError: 'Hình ảnh phải là JPEG, PNG hoặc WebP và không vượt quá 5 MB.',
    discard: 'Bỏ nội dung bài học đang soạn?',
  };

  const validCards = cards.every((card) => (
    card.english.trim()
    && card.vietnamese.trim()
    && card.meaning.trim()
  ));
  const updateCard = (
    cardId: string,
    field: 'english' | 'vietnamese' | 'meaning',
    value: string,
  ) => {
    setCards((current) => current.map((card) => (
      card.id === cardId ? { ...card, [field]: value } : card
    )));
  };

  const setCardFile = (cardId: string, file?: File) => {
    if (file && (
      file.size > MAX_FLASHCARD_IMAGE_BYTES
      || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    )) {
      setError(copy.imageError);
      return;
    }

    setError('');
    setCards((current) => current.map((card) => (
      card.id === cardId ? { ...card, file } : card
    )));
  };

  const moveCard = (index: number, offset: -1 | 1) => {
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= cards.length) return;

    setCards((current) => {
      const next = [...current];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const submit = () => {
    if (title.trim().length < 3) {
      setError(copy.titleRequired);
      return;
    }
    if (kind === 'flashcard' && !validCards) {
      setError(copy.cardsRequired);
      return;
    }

    startTransition(async () => {
      setError('');

      const standardPayload = {
        courseId,
        sectionId,
        groupId,
        kind: 'standard' as const,
        title,
        description,
        publishNow,
        contentHtml,
        videoUrl,
        estimatedTime: estimatedTime || undefined,
      };

      let payload: unknown = standardPayload;
      if (kind === 'flashcard') {
        const formData = new FormData();
        formData.set('payload', JSON.stringify({
          courseId,
          sectionId,
          groupId,
          kind,
          title,
          description,
          publishNow,
          cards: cards.map((card, sortOrder) => ({
            english: card.english,
            vietnamese: card.vietnamese,
            meaning: card.meaning,
            sortOrder,
            hasImage: Boolean(card.file),
          })),
        }));
        cards.forEach((card, index) => {
          if (card.file) formData.set(`image-${index}`, card.file);
        });
        payload = formData;
      }

      const result = await createLessonAction(payload);
      if (!result.success) {
        setError(result.error === 'image' ? copy.imageError : copy.error);
        return;
      }

      onCreated?.();
      if (!embedded) setOpen(false);
    });
  };

  const close = () => {
    const hasDraft = title || description || contentHtml
      || cards.some((card) => card.english || card.vietnamese || card.meaning || card.file);
    if (hasDraft && !window.confirm(copy.discard)) return;
    setOpen(false);
  };

  const formBody = (
    <div className="space-y-6 rounded-[2rem] bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900">{copy.title}</h2>
        <p className="mt-1 text-sm font-bold text-gela-green-dark">{sectionTitle}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <TypeButton
          active={kind === 'standard'}
          icon={BookOpen}
          title={copy.standard}
          description={copy.standardHint}
          onClick={() => setKind('standard')}
        />
        <TypeButton
          active={kind === 'flashcard'}
          icon={Layers3}
          title={copy.flashcard}
          description={copy.flashcardHint}
          onClick={() => setKind('flashcard')}
        />
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-black text-slate-800">{copy.lessonTitle} *</span>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={inputClass}
          maxLength={160}
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-black text-slate-800">{copy.description}</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className={inputClass}
          rows={3}
          maxLength={500}
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-black text-slate-800">{copy.audience}</span>
        <select
          value={groupId}
          onChange={(event) => setGroupId(event.target.value)}
          className={inputClass}
        >
          <option value="">{copy.allStudents}</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>{group.name}</option>
          ))}
        </select>
      </label>

      {kind === 'standard' ? (
        <div className="grid gap-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-black text-slate-800">{copy.video}</span>
            <input
              type="url"
              value={videoUrl}
              onChange={(event) => setVideoUrl(event.target.value)}
              className={inputClass}
              placeholder="https://www.youtube.com/embed/..."
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-black text-slate-800">{copy.notes}</span>
            <textarea
              value={contentHtml}
              onChange={(event) => setContentHtml(event.target.value)}
              className={inputClass}
              rows={6}
              maxLength={20_000}
            />
          </label>
          <label className="block max-w-xs space-y-1.5">
            <span className="text-sm font-black text-slate-800">{copy.minutes}</span>
            <input
              type="number"
              min={1}
              max={1000}
              value={estimatedTime}
              onChange={(event) => setEstimatedTime(event.target.value)}
              className={inputClass}
            />
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          {cards.map((card, index) => (
            <fieldset key={card.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <legend className="px-2 font-black text-slate-800">
                {copy.card} {index + 1}
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  aria-label={`${copy.english} ${index + 1}`}
                  value={card.english}
                  onChange={(event) => updateCard(card.id, 'english', event.target.value)}
                  className={inputClass}
                  placeholder={copy.english}
                />
                <input
                  aria-label={`${copy.vietnamese} ${index + 1}`}
                  value={card.vietnamese}
                  onChange={(event) => updateCard(card.id, 'vietnamese', event.target.value)}
                  className={inputClass}
                  placeholder={copy.vietnamese}
                />
              </div>
              <textarea
                aria-label={`${copy.meaning} ${index + 1}`}
                value={card.meaning}
                onChange={(event) => updateCard(card.id, 'meaning', event.target.value)}
                className={`${inputClass} mt-3`}
                placeholder={copy.meaning}
                rows={2}
              />
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <label className="block space-y-1.5">
                  <span className="text-sm font-black text-slate-700">{copy.image}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setCardFile(card.id, event.target.files?.[0])}
                    className="block w-full text-sm font-semibold text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-[#e8f5e1] file:px-3 file:py-2 file:font-black file:text-gela-green-dark"
                  />
                </label>
                <div className="flex gap-2">
                  <IconButton label={copy.moveUp} disabled={index === 0} onClick={() => moveCard(index, -1)}><ArrowUp /></IconButton>
                  <IconButton label={copy.moveDown} disabled={index === cards.length - 1} onClick={() => moveCard(index, 1)}><ArrowDown /></IconButton>
                  <IconButton label={copy.removeCard} disabled={cards.length === 1} onClick={() => setCards((current) => current.filter((item) => item.id !== card.id))}><Trash2 /></IconButton>
                </div>
              </div>
              {card.file ? (
                <div className="mt-3 flex items-center gap-3 rounded-xl bg-white p-2">
                  <CardImagePreview
                    key={`${card.file.name}-${card.file.size}-${card.file.lastModified}`}
                    file={card.file}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-600">{card.file.name}</span>
                  <button type="button" onClick={() => setCardFile(card.id)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label={copy.removeImage}><X className="h-4 w-4" /></button>
                </div>
              ) : null}
              <FlashcardDraftPreview card={card} copy={copy} />
            </fieldset>
          ))}
          <button
            type="button"
            disabled={cards.length >= 50}
            onClick={() => setCards((current) => [...current, createDraftCard()])}
            className="inline-flex items-center gap-2 rounded-xl border border-dashed border-gela-green px-4 py-2.5 font-black text-gela-green-dark disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {copy.addCard}
          </button>
        </div>
      )}

      <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 font-bold text-slate-700">
        <input
          type="checkbox"
          checked={publishNow}
          onChange={(event) => setPublishNow(event.target.checked)}
          className="h-5 w-5 accent-gela-green"
        />
        {copy.publish}
      </label>

      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>
      ) : null}

      <button
        type="button"
        disabled={pending}
        onClick={submit}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gela-green px-5 py-3 font-black text-white shadow-lg transition hover:bg-[#63ad39] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/30"
      >
        <Check className="h-5 w-5" />
        {pending ? copy.creating : copy.create}
      </button>
    </div>
  );

  if (embedded) return formBody;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={compact ? "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-600 transition hover:border-gela-green hover:bg-[#e8f5e1]/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/20" : "mt-3 w-full rounded-2xl border-2 border-dashed border-slate-300 bg-white px-4 py-3 text-left transition hover:border-gela-green hover:bg-[#e8f5e1]/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/20"}
      >
        <span className={`flex items-center gap-2 ${compact ? "" : "text-sm"} font-black text-slate-600`}>
          <Plus className="h-4 w-4" />
          {compact ? (isEnglish ? 'Add lesson' : 'Thêm bài học') : copy.trigger}
        </span>
        {!compact ? <span className="mt-1 block pl-6 text-xs font-semibold text-slate-400">{sectionTitle}</span> : null}
      </button>

      {open ? (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true">
          <div className="mx-auto max-w-3xl">
            <button type="button" onClick={close} className="mb-3 ml-auto flex items-center gap-2 rounded-xl bg-white px-4 py-2 font-black text-slate-600">
              {copy.close}<X className="h-4 w-4" />
            </button>
            {formBody}
          </div>
        </div>
      ) : null}
    </>
  );
}

function TypeButton({
  active,
  icon: Icon,
  title,
  description,
  onClick,
}: {
  active: boolean;
  icon: typeof BookOpen;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-2xl border-2 p-4 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/20 ${active ? 'border-gela-green bg-[#e8f5e1]' : 'border-slate-200 bg-white hover:border-slate-300'}`}
    >
      <Icon className="h-6 w-6 text-gela-green-dark" />
      <strong className="mt-3 block text-sm font-black text-slate-900">{title}</strong>
      <span className="mt-1 block text-xs font-semibold leading-5 text-slate-500">{description}</span>
    </button>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-gela-green hover:text-gela-green-dark disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/20"
    >
      {children}
    </button>
  );
}

function FlashcardDraftPreview({
  card,
  copy,
}: {
  card: DraftCard;
  copy: Record<string, string>;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="mt-5 border-t border-slate-200 pt-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs font-black uppercase tracking-[0.16em] text-gela-green-dark">
          {copy.preview}
        </span>
        <span className="text-xs font-bold text-slate-400">
          {flipped ? copy.back : copy.front}
        </span>
      </div>
      <button
        type="button"
        aria-label={copy.flip}
        aria-pressed={flipped}
        onClick={() => setFlipped((current) => !current)}
        className="group h-80 w-full rounded-[1.75rem] outline-none [perspective:1200px] focus-visible:ring-4 focus-visible:ring-gela-green/30 motion-reduce:[perspective:none]"
      >
        <span
          className="relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none"
          style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        >
          <span className="absolute inset-0 flex flex-col overflow-hidden rounded-[1.75rem] border-[8px] border-gela-green bg-white p-4 shadow-lg [backface-visibility:hidden]">
            {card.file ? (
              <>
                <span className="relative grid flex-1 place-items-center overflow-hidden rounded-2xl bg-[#e8f5e1]">
                  <CardImagePreview
                    key={`${card.file.name}-${card.file.size}-${card.file.lastModified}-preview`}
                    file={card.file}
                    large
                  />
                </span>
                <strong className="mt-4 truncate text-center text-3xl font-black text-slate-900">
                  {card.english || 'English'}
                </strong>
              </>
            ) : (
              <span className="grid h-full place-items-center px-4">
                <strong className="text-center text-4xl font-black text-slate-900">
                  {card.english || 'English'}
                </strong>
              </span>
            )}
          </span>

          <span className="absolute inset-0 flex flex-col items-center justify-center rounded-[1.75rem] border-[8px] border-gela-gold bg-white p-6 text-center shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <span className="text-xs font-black uppercase tracking-[0.16em] text-gela-green-dark">
              {copy.vietnamese}
            </span>
            <strong className="mt-3 text-3xl font-black text-slate-900">
              {card.vietnamese || 'Tiếng Việt'}
            </strong>
            <span className="my-5 h-0.5 w-20 bg-slate-200" />
            <span className="line-clamp-4 text-base font-semibold leading-7 text-slate-600">
              {card.meaning || copy.meaning}
            </span>
          </span>
        </span>
      </button>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-400">
        <RotateCcw className="h-3.5 w-3.5" />
        {copy.flip}
      </p>
    </div>
  );
}

function CardImagePreview({ file, large = false }: { file: File; large?: boolean }) {
  const [url] = useState(() => URL.createObjectURL(file));

  useEffect(() => {
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return (
    <Image
      unoptimized
      src={url}
      alt=""
      width={large ? 480 : 64}
      height={large ? 240 : 48}
      className={large ? 'h-full w-full object-contain p-3' : 'h-12 w-16 rounded-lg object-cover'}
    />
  );
}
