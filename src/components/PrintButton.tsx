"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
    >
      <Printer className="h-4 w-4" />
      Print Job &amp; Greeting Slip
    </button>
  );
}
