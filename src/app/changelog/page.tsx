import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { formatDate } from "@/lib/utils";
import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Changelog",
  description: "What shipped — a public feed of all released design versions.",
};

export const revalidate = 60;

type Entry = {
  id: string;
  version_number: string;
  version_name: string | null;
  changelog: string | null;
  designer_notes: string | null;
  cover_image: string | null;
  figma_url: string | null;
  live_url: string | null;
  approved_at: string | null;
  created_at: string;
  project: {
    id: string;
    name: string;
    slug: string;
    cover_image: string | null;
  } | null;
  approved_by: {
    name: string | null;
    avatar: string | null;
  } | null;
};

async function getPublicChangelog(): Promise<Entry[]> {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data } = await supabase
    .from("project_versions")
    .select(`
      id,
      version_number,
      version_name,
      changelog,
      designer_notes,
      cover_image,
      figma_url,
      live_url,
      approved_at,
      created_at,
      project:projects!project_id (id, name, slug, cover_image),
      approved_by:users!approved_by_id (name, avatar)
    `)
    .eq("status", "RELEASED")
    .is("deleted_at", null)
    .order("approved_at", { ascending: false })
    .limit(60);

  return (data as unknown as Entry[]) ?? [];
}

function groupByMonth(entries: Entry[]) {
  const groups: Record<string, Entry[]> = {};
  for (const e of entries) {
    const d = new Date(e.approved_at ?? e.created_at);
    const key = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    if (!groups[key]) groups[key] = [];
    groups[key].push(e);
  }
  return groups;
}

function Badge({ label }: { label: string }) {
  const map: Record<string, string> = {
    RELEASED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    APPROVED: "bg-blue-50 text-blue-700 ring-blue-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${map[label] ?? "bg-zinc-100 text-zinc-600 ring-zinc-200"}`}>
      Released
    </span>
  );
}

export default async function ChangelogPage() {
  const entries = await getPublicChangelog();
  const grouped = groupByMonth(entries);
  const months = Object.keys(grouped);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-zinc-100 bg-white/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-3xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-zinc-900 flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="1" width="5" height="5" rx="1" fill="white" />
                <rect x="8" y="1" width="5" height="5" rx="1" fill="white" opacity=".6" />
                <rect x="1" y="8" width="5" height="5" rx="1" fill="white" opacity=".6" />
                <rect x="8" y="8" width="5" height="5" rx="1" fill="white" opacity=".3" />
              </svg>
            </div>
            <span className="font-semibold text-zinc-900 text-sm">DesignVault</span>
          </div>
          <a href="/login" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
            Sign in →
          </a>
        </div>
      </header>

      {/* Hero */}
      <div className="mx-auto max-w-3xl px-6 pt-14 pb-10">
        <p className="text-xs font-medium uppercase tracking-widest text-zinc-400 mb-3">What shipped</p>
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900">Changelog</h1>
        <p className="mt-3 text-zinc-500 text-base leading-relaxed max-w-xl">
          A public record of every released design version — from first draft to final delivery.
        </p>
      </div>

      {/* Feed */}
      <main className="mx-auto max-w-3xl px-6 pb-24">
        {months.length === 0 ? (
          <div className="text-center py-24 text-zinc-400">
            <div className="text-5xl mb-4">✦</div>
            <p className="text-lg font-medium text-zinc-600">Nothing released yet</p>
            <p className="text-sm mt-1">Approved versions will appear here automatically.</p>
          </div>
        ) : (
          <div className="space-y-16">
            {months.map((month) => (
              <section key={month}>
                {/* Month label */}
                <div className="flex items-center gap-4 mb-8">
                  <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest whitespace-nowrap">
                    {month}
                  </h2>
                  <div className="h-px flex-1 bg-zinc-100" />
                </div>

                <div className="space-y-10">
                  {grouped[month].map((entry) => (
                    <article key={entry.id} className="group">
                      {/* Meta row */}
                      <div className="flex items-center gap-3 mb-3">
                        <Badge label="RELEASED" />
                        <span className="text-xs text-zinc-400">
                          {formatDate(entry.approved_at ?? entry.created_at)}
                        </span>
                        {entry.project && (
                          <>
                            <span className="text-zinc-200">·</span>
                            <span className="text-xs font-medium text-zinc-500">
                              {entry.project.name}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Card */}
                      <div className="rounded-2xl border border-zinc-100 bg-zinc-50 overflow-hidden transition-shadow group-hover:shadow-md group-hover:border-zinc-200">
                        {/* Cover image */}
                        {entry.cover_image && (
                          <div className="relative h-56 w-full bg-zinc-100">
                            <Image
                              src={entry.cover_image}
                              alt={entry.version_name ?? `v${entry.version_number}`}
                              fill
                              className="object-cover"
                            />
                          </div>
                        )}

                        <div className="p-6">
                          {/* Version heading */}
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="text-lg font-semibold text-zinc-900 leading-snug">
                                {entry.version_name
                                  ? entry.version_name
                                  : `Version ${entry.version_number}`}
                              </h3>
                              <p className="text-xs text-zinc-400 mt-0.5">v{entry.version_number}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {entry.figma_url && (
                                <a
                                  href={entry.figma_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 transition-colors"
                                >
                                  <svg width="12" height="12" viewBox="0 0 38 57" fill="none" aria-hidden>
                                    <path d="M19 28.5A9.5 9.5 0 1 1 28.5 19H19v9.5Z" fill="#1ABCFE"/>
                                    <path d="M9.5 47.5a9.5 9.5 0 0 1 9.5-9.5V47.5a9.5 9.5 0 0 1-9.5 9.5 9.5 9.5 0 0 1 0-19Z" fill="#0ACF83"/>
                                    <path d="M9.5 9.5A9.5 9.5 0 0 1 19 0v19H9.5A9.5 9.5 0 0 1 0 9.5a9.5 9.5 0 0 1 9.5-9.5Z" fill="#FF7262"/>
                                    <path d="M19 0h9.5a9.5 9.5 0 1 1 0 19H19V0Z" fill="#F24E1E"/>
                                    <path d="M28.5 28.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19Z" fill="#A259FF"/>
                                  </svg>
                                  Figma
                                </a>
                              )}
                              {entry.live_url && (
                                <a
                                  href={entry.live_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 transition-colors"
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                                    <polyline points="15 3 21 3 21 9"/>
                                    <line x1="10" y1="14" x2="21" y2="3"/>
                                  </svg>
                                  Live
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Changelog / notes */}
                          {entry.changelog && (
                            <div className="mt-4">
                              <ChangelogBody text={entry.changelog} />
                            </div>
                          )}

                          {entry.designer_notes && (
                            <div className="mt-3 rounded-xl bg-white border border-zinc-100 px-4 py-3">
                              <p className="text-xs font-medium text-zinc-400 mb-1">Designer notes</p>
                              <p className="text-sm text-zinc-600 leading-relaxed">{entry.designer_notes}</p>
                            </div>
                          )}

                          {/* Approved by */}
                          {entry.approved_by && (
                            <div className="mt-4 flex items-center gap-2">
                              {entry.approved_by.avatar ? (
                                <Image
                                  src={entry.approved_by.avatar}
                                  alt={entry.approved_by.name ?? ""}
                                  width={20}
                                  height={20}
                                  className="rounded-full"
                                />
                              ) : (
                                <div className="h-5 w-5 rounded-full bg-zinc-200 flex items-center justify-center text-[10px] font-medium text-zinc-500">
                                  {(entry.approved_by.name ?? "?")[0]}
                                </div>
                              )}
                              <span className="text-xs text-zinc-400">
                                Approved by{" "}
                                <span className="font-medium text-zinc-500">{entry.approved_by.name}</span>
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-100 py-8">
        <div className="mx-auto max-w-3xl px-6 flex items-center justify-between text-xs text-zinc-400">
          <span>Powered by DesignVault</span>
          <a href="/login" className="hover:text-zinc-600 transition-colors">Sign in to manage →</a>
        </div>
      </footer>
    </div>
  );
}

function ChangelogBody({ text }: { text: string }) {
  const lines = text.split("\n").filter(Boolean);
  const bullets = lines.filter((l) => l.startsWith("- ") || l.startsWith("• "));
  const prose = lines.filter((l) => !l.startsWith("- ") && !l.startsWith("• "));

  return (
    <div className="space-y-2 text-sm text-zinc-600 leading-relaxed">
      {prose.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      {bullets.length > 0 && (
        <ul className="space-y-1 mt-2">
          {bullets.map((b, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-300" />
              <span>{b.replace(/^[-•]\s/, "")}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
