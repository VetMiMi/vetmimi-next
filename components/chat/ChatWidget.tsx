"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChatCircleDots, X } from "@phosphor-icons/react";
import { usePathname } from "@/i18n/navigation";
import type { PublicBookableServiceList } from "@/lib/api/types/booking";
import { ChatPanel } from "./ChatPanel";
import type { ChatBooking } from "./booking";

// The round button in the corner of every public page, and the panel it
// opens. FloatingCTA on the home page moves up when it sees
// data-chat-launcher, so the two never overlap.
export function ChatWidget({
  services,
  formToken,
}: {
  services: PublicBookableServiceList | null;
  formToken: string;
}) {
  const t = useTranslations("chat");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Kept here, so closing the panel does not lose a half-filled form.
  const [booking, setBooking] = useState<ChatBooking | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    launcher.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      launcher.current?.focus();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  // A video session keeps the whole screen.
  if (pathname.startsWith("/session/")) return null;

  return (
    <>
      {open && (
        <ChatPanel
          services={services}
          formToken={formToken}
          booking={booking}
          onBooking={setBooking}
          onClose={close}
        />
      )}
      <button
        ref={launcher}
        type="button"
        data-chat-launcher
        aria-expanded={open}
        aria-label={open ? t("launcher.close") : t("launcher.open")}
        onClick={() => (open ? close() : setOpen(true))}
        className="fixed right-7 bottom-7 z-300 flex size-14 cursor-pointer items-center justify-center rounded-pill bg-indigo text-white shadow-lifted transition-transform duration-200 hover:scale-105 motion-reduce:transition-none"
      >
        {open ? (
          <X size={24} weight="bold" aria-hidden />
        ) : (
          <ChatCircleDots size={28} weight="fill" aria-hidden />
        )}
      </button>
    </>
  );
}
