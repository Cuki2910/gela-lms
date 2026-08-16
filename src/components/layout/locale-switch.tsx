"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Globe2, LoaderCircle } from "lucide-react";

import { setUserLocaleAction } from "@/features/users/actions";

type LocaleSwitchProps = {
  isEnglish: boolean;
  returnTo: string;
};

export default function LocaleSwitch({ isEnglish, returnTo }: LocaleSwitchProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const locale = isEnglish ? "vi-VN" : "en-US";

  function switchLocale() {
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("returnTo", returnTo);
    startTransition(async () => {
      await setUserLocaleAction(formData);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      aria-label={isEnglish ? "Chuyển sang tiếng Việt" : "Switch to English"}
      disabled={isPending}
      onClick={switchLocale}
      className="flex h-11 items-center gap-2 rounded-2xl bg-white px-3 text-sm font-extrabold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:text-gela-green disabled:cursor-wait disabled:opacity-60"
    >
      {isPending ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Globe2 className="h-4 w-4" />}
      {isEnglish ? "EN" : "VI"}
    </button>
  );
}
