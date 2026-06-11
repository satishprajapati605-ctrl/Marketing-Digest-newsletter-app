"use client";

import Link from "next/link";

export default function ArticleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-16 text-center">
      <div className="text-4xl">⚠️</div>
      <h1 className="mt-4 text-2xl font-bold text-gray-900">
        Couldn&apos;t load this article
      </h1>
      <p className="mt-2 text-sm text-gray-500">
        Something went wrong while preparing the AI summary.
      </p>

      {/* The actual error message — useful for debugging the deployment. */}
      <pre className="mx-auto mt-5 max-w-full overflow-x-auto rounded-lg bg-gray-100 p-4 text-left text-xs text-gray-600">
        {error.message}
        {error.digest ? `\n\ndigest: ${error.digest}` : ""}
      </pre>

      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={reset}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-emerald-300"
        >
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
