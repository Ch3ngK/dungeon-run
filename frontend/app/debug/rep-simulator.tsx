"use client";

import Image from "next/image";
import { useState } from "react";
import { nextStrength, type RepResult } from "@/lib/game/strength";

const initialSession = {
  strength: 10,
  valid: 0,
  rejected: 0,
  feedback: "Choose a push-up result to begin.",
};

export default function RepSimulator() {
  const [session, setSession] = useState(initialSession);

  function simulate(result: RepResult) {
    setSession((previous) => {
      const strength = nextStrength(previous.strength, result);
      return {
        ...previous,
        [result]: previous[result] + 1,
        strength,
        feedback: `${result === "valid" ? "Valid" : "Rejected"} push-up · STR ${previous.strength} → ${strength}`,
      };
    });
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[#090c18] px-4 py-8 text-white">
      <section className="w-full max-w-lg border-2 border-[#605682] bg-[#17172c] shadow-[6px_6px_0_#000]">
        <header className="flex items-center justify-between gap-3 p-5">
          <h1 className="text-sm leading-relaxed text-amber-300 sm:text-lg">Training room</h1>
          <button
            className="cursor-pointer font-mono text-sm text-slate-300 underline underline-offset-4 hover:text-white"
            onClick={() => setSession(initialSession)}
          >
            Reset
          </button>
        </header>
        <div className="flex aspect-[2/1] items-end justify-center border-y-2 border-[#605682] bg-[url('/home-hub.png')] bg-cover bg-center pb-[4%] [image-rendering:pixelated]">
          <Image src="/guy.png" alt="" width={356} height={553} unoptimized className="h-3/4 w-auto" />
        </div>
        <div className="p-5">
          <dl className="grid grid-cols-3 text-center">
            {([
              ["Strength", session.strength, "text-amber-300"],
              ["Valid", session.valid, "text-emerald-300"],
              ["Rejected", session.rejected, "text-rose-300"],
            ] as const).map(([label, value, color]) => (
              <div key={label}>
                <dt className="font-mono text-sm text-slate-300">{label}</dt>
                <dd className={`mt-2 text-xl ${color}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <p role="status" className="my-5 bg-[#0c0c1e] p-3 text-center font-mono text-sm">
            {session.feedback}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              className="cursor-pointer border-b-4 border-emerald-700 bg-emerald-300 px-2 py-4 text-[10px] text-emerald-950 hover:brightness-110 active:translate-y-0.5"
              onClick={() => simulate("valid")}
            >
              Valid push-up
            </button>
            <button
              className="cursor-pointer border-b-4 border-rose-800 bg-rose-300 px-2 py-4 text-[10px] text-rose-950 hover:brightness-110 active:translate-y-0.5"
              onClick={() => simulate("rejected")}
            >
              Rejected push-up
            </button>
          </div>
          <p className="mt-5 text-center font-mono text-xs text-slate-400">
            Debug mode · Camera off · Progress stays on this page
          </p>
        </div>
      </section>
    </main>
  );
}
