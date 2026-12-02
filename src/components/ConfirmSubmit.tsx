"use client";

/** Absende-Button mit „Bist du sicher?“-Nachfrage. */
export function ConfirmSubmit({
  message,
  className,
  children,
  name,
  value,
  formAction,
}: {
  message: string;
  className?: string;
  children: React.ReactNode;
  name?: string;
  value?: string;
  formAction?: (f: FormData) => void | Promise<void>;
}) {
  return (
    <button
      type="submit"
      className={className}
      name={name}
      value={value}
      formAction={formAction}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
