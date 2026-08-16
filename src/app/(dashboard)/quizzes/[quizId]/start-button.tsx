import { startQuizAttemptFormAction } from "@/features/quizzes/actions";

type StartQuizButtonProps = {
  quizId: string;
  label: string;
  pendingLabel: string;
};

export default function StartQuizButton({ quizId, label, pendingLabel }: StartQuizButtonProps) {
  return (
    <form action={startQuizAttemptFormAction.bind(null, quizId)} className="pt-2">
      <button
        type="submit"
        className="w-full h-14 bg-gela-green hover:bg-gela-green-dark text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {label}
      </button>
      <noscript><p className="mt-2 text-center text-xs font-semibold text-slate-500">{pendingLabel}</p></noscript>
    </form>
  );
}
