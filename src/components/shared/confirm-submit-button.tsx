"use client";

import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";

type ConfirmSubmitButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  pendingLabel: string;
  confirmMessage: string;
};

export function ConfirmSubmitButton({ children, disabled, pendingLabel, confirmMessage, onClick, ...props }: ConfirmSubmitButtonProps) {
  const { pending } = useFormStatus();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!window.confirm(confirmMessage)) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      {...props}
      type="submit"
      onClick={handleClick}
      disabled={disabled || pending}
      aria-busy={pending}
      className={`${props.className ?? ""} disabled:cursor-wait disabled:opacity-70`}
    >
      {pending ? <><LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />{pendingLabel}</> : children}
    </button>
  );
}
