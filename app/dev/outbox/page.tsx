import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppHeader, Card, Chip } from "@/components/app/ui";
import { getDb } from "@/lib/db";
import { appEnv } from "@/lib/app-env";
import { recentActivity } from "@/lib/activity";

export const metadata: Metadata = { title: "Dev outbox", robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Development only (DEV_TOOLS): every email the app "sent" in stub mode, with
 * its links, plus the full activity log. Lets you click magic links without a
 * real mailbox. Returns 404 when dev tools are off.
 */
export default async function Outbox() {
  if (!appEnv.devTools()) notFound();
  const db = await getDb();
  const emails = await recentActivity(db, { channel: "email", limit: 50 });
  const all = await recentActivity(db, { limit: 80 });
  return (
    <div className="min-h-dvh bg-mist">
      <AppHeader right={<Chip tone="warn">Dev tools</Chip>} />
      <main className="mx-auto max-w-4xl space-y-8 px-4 py-10">
        <section>
          <h1 className="text-title font-medium">Outbox</h1>
          <p className="mt-1 text-muted">Email mode: {appEnv.emailMode()}. In stub mode nothing is delivered; open the links here instead.</p>
          <div className="mt-4 space-y-3">
            {emails.map((e) => {
              const m = e.meta as { to?: string; subject?: string; delivery?: string; preview?: { text: string; links: string[] } };
              return (
                <Card key={e.id}>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                    <span>{new Date(e.at).toLocaleString("en-US")}</span>
                    <span>to {m.to}</span>
                    <Chip tone={m.delivery === "failed" ? "bad" : "wait"}>{m.delivery}</Chip>
                    <span className="font-mono">{e.kind}</span>
                  </div>
                  <div className="mt-1 font-medium">{m.subject}</div>
                  {m.preview && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm">Show email</summary>
                      <pre className="mt-2 whitespace-pre-wrap font-sans text-sm">{m.preview.text}</pre>
                    </details>
                  )}
                  {m.preview?.links.map((l) => (
                    <a key={l} href={l} className="mt-2 block break-all text-sm text-green-dark underline">
                      {l}
                    </a>
                  ))}
                </Card>
              );
            })}
            {!emails.length && <p className="text-muted">No emails yet.</p>}
          </div>
        </section>
        <section>
          <h2 className="text-lg font-medium">Activity log (latest 80)</h2>
          <div className="mt-3 overflow-x-auto rounded-card bg-white">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="p-2 font-medium">When</th>
                  <th className="p-2 font-medium">Who</th>
                  <th className="p-2 font-medium">Channel</th>
                  <th className="p-2 font-medium">Kind</th>
                  <th className="p-2 font-medium">Ref</th>
                </tr>
              </thead>
              <tbody>
                {all.map((a) => (
                  <tr key={a.id} className="border-t border-line">
                    <td className="p-2 whitespace-nowrap">{new Date(a.at).toLocaleTimeString("en-US")}</td>
                    <td className="p-2">{a.person_email ?? a.org_name ?? "system"}</td>
                    <td className="p-2">{a.channel}</td>
                    <td className="p-2 font-mono">{a.kind}</td>
                    <td className="p-2">{a.ref}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
