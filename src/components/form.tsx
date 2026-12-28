"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/form";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

export function ActionForm({ action, children, submit, className = "grid gap-4", buttonClass = "btn justify-self-start", resetOnOk = false }: {
  action: Action; children?: React.ReactNode; submit: string; className?: string; buttonClass?: string; resetOnOk?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && resetOnOk) ref.current?.reset(); }, [state, resetOnOk]);
  return (
    <form ref={ref} action={dispatch} className={className} onSubmit={(e) => {
      // Invio manuale: React svuoterebbe i campi anche quando la validazione fallisce.
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      startTransition(() => dispatch(data));
    }}>
      {children}
      <button className={buttonClass} disabled={pending}>{pending ? "Un momento…" : submit}</button>
      <div aria-live="polite" className="text-sm empty:hidden">
        {state?.error && <p className="font-medium text-red">{state.error}</p>}
        {state?.ok && <p className="font-medium text-green">{state.ok}</p>}
        {state?.link && <CopyLink link={state.link} />}
      </div>
    </form>
  );
}

export function CopyLink({ link, label = "Link di invito" }: { link: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-2 flex gap-2">
      <input className="input text-sm" readOnly value={link} aria-label={label} onFocus={(e) => e.target.select()} />
      <button type="button" className="btn-soft" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>
        {copied ? "Copiato" : "Copia"}
      </button>
    </span>
  );
}

/** Pulsante di una riga di elenco. Con `confirm` chiede conferma prima di procedere. */
export function RowButton({ children, className = "btn-text", confirm: ask }: { children: React.ReactNode; className?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} onClick={(e) => { if (ask && !window.confirm(ask)) e.preventDefault(); }}>{children}</button>;
}
