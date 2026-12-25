"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error("Global Error Boundary caught an error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-[#f6f8fa] text-[#0f172a] font-sans antialiased">
        <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 bg-red-50 border border-red-200 text-red-600 rounded-2xl flex items-center justify-center mb-5">
            <AlertTriangle size={30} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
            Something went wrong
          </h1>
          <p className="text-slate-600 text-sm sm:text-base mb-7 max-w-md leading-relaxed">
            An unexpected error occurred while rendering this page. Please try again or return to the homepage.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f2a43] text-white text-sm font-semibold hover:bg-[#163a5c] transition-colors cursor-pointer"
            >
              <RefreshCcw size={16} />
              Try Again
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.href = "/";
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Return Home
            </button>
          </div>
          {process.env.NODE_ENV === "development" && error?.message && (
            <div className="mt-8 p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl max-w-2xl w-full text-left overflow-auto text-xs font-mono">
              <p className="font-bold mb-1">Developer Error Details:</p>
              <p>{error.message}</p>
            </div>
          )}
        </div>
      </body>
    </html>
  );
}
