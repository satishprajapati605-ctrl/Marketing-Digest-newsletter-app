"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Sparkles } from "@/components/Icons";

type RunState = "idle" | "running" | "done" | "error";

export function RunNowButton() {
  const router = useRouter();
  const [state, setState] = useState<RunState>("idle");
  const [message, setMessage] = useState("");

  async function run() {
    setState("running");
    setMessage("");
    try {
      const res = await fetch("/api/run-now", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setState("done");
        setMessage(
          `Fetched ${data.fetched}, ${data.inserted} new. ` +
            (data.emailed
              ? `📧 Emailed ${data.selected} article(s).`
              : "Nothing new to email right now."),
        );
        router.refresh();
      } else {
        setState("error");
        setMessage(data.error ?? "Something went wrong.");
      }
    } catch (e) {
      setState("error");
      setMessage((e as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <button
        onClick={run}
        disabled={state === "running"}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {state === "running" ? (
          <>
            <RefreshCw className="h-4 w-4 animate-spin" />
            Running…
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Run digest now
          </>
        )}
      </button>
      {message && (
        <span
          className={`animate-fade-in text-sm ${state === "error" ? "text-red-600" : "text-gray-600"}`}
        >
          {message}
        </span>
      )}
    </div>
  );
}
