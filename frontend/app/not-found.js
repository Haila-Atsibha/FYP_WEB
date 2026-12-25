import Link from "next/link";
import { Home, Compass, FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-16 bg-background">
      <div className="max-w-md w-full text-center bg-surface border border-border rounded-2xl p-8 sm:p-10 shadow-[var(--card-shadow)] space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-primary-soft border border-primary/15 text-primary flex items-center justify-center mx-auto">
          <FileQuestion size={28} />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-secondary">
            404 Error
          </p>
          <h1 className="text-2xl font-bold font-heading text-foreground">
            Page not found
          </h1>
          <p className="text-sm text-text-muted leading-relaxed">
            The page you&apos;re looking for doesn&apos;t exist or may have been moved.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-semibold transition-colors"
          >
            <Home size={15} /> Go Home
          </Link>
          <Link
            href="/services"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface border border-border text-foreground hover:bg-surface-hover text-sm font-semibold transition-colors"
          >
            <Compass size={15} /> Browse Services
          </Link>
        </div>
      </div>
    </div>
  );
}
