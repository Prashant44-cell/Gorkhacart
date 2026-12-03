"use client";
import { useEffect, useRef } from "react";
import { useAuthStore } from "@/store/authStore";
import { CustomerAuthForm } from "./CustomerAuthForm";
export function AuthPortal() {
  const { isAuthPortalOpen, toggleAuthPortal } = useAuthStore();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (isAuthPortalOpen) dialog.current?.showModal(); else dialog.current?.close();
  }, [isAuthPortalOpen]);
  return <dialog ref={dialog} onCancel={() => toggleAuthPortal(false)} onClose={() => toggleAuthPortal(false)}
    aria-label="Customer sign in" className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-surface-elevated text-text-primary border border-border-default p-0 backdrop:bg-black/60 shadow-2xl">
    <button onClick={() => toggleAuthPortal(false)} className="block ml-auto px-4 pt-3 text-sm text-text-secondary hover:text-text-primary underline">Close</button>
    {isAuthPortalOpen && <CustomerAuthForm />}
  </dialog>;
}
