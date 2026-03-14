import Link from "next/link";

export default function HomePage() {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Anchorage Digital MVP</h1>
      <p className="max-w-2xl text-muted">
        Next.js 15 scaffold with App Router, Tailwind, shadcn/ui primitives, and Supabase SSR helpers.
      </p>
      <Link
        className="inline-flex items-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition hover:opacity-90"
        href="/dashboard"
      >
        Open Dashboard
      </Link>
    </section>
  );
}