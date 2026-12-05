"use client";

import { useEffect } from "react";
import { PlanDayPanel, type PlanDayPanelProps } from "@/components/plan/PlanDayPanel";

export function PlanDayOverlay(props: PlanDayPanelProps) {
  const { onClose } = props;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10" role="presentation">
      <button type="button" className="absolute inset-0 bg-ink/45" aria-label="Close day" onClick={onClose} />
      <div className="relative z-10 flex max-h-[min(88vh,52rem)] w-full max-w-[min(56rem,94vw)] flex-col">
        <PlanDayPanel {...props} className="h-full max-h-[inherit] w-full shadow-2xl" />
      </div>
    </div>
  );
}