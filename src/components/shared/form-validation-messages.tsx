"use client";

import { useEffect } from "react";

const REQUIRED_MESSAGE = { vi: "Vui lòng điền vào trường này.", en: "Please fill out this field." };

function isFormField(target: EventTarget | null): target is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

export function FormValidationMessages() {
  useEffect(() => {
    const onInvalid = (event: Event) => {
      const target = event.target;
      if (!isFormField(target) || !target.validity.valueMissing) return;
      const isEnglish = target.closest("[lang]")?.getAttribute("lang") === "en";
      target.setCustomValidity(isEnglish ? REQUIRED_MESSAGE.en : REQUIRED_MESSAGE.vi);
    };

    const onInputOrChange = (event: Event) => {
      if (isFormField(event.target)) event.target.setCustomValidity("");
    };

    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("input", onInputOrChange, true);
    document.addEventListener("change", onInputOrChange, true);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("input", onInputOrChange, true);
      document.removeEventListener("change", onInputOrChange, true);
    };
  }, []);

  return null;
}
