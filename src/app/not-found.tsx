import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found | Maleek Taiwo" };

export default function NotFound() {
  return (
    <main className="not-found">
      <h1>This page isn&apos;t here</h1>
      <p>The link may be old, or the address may have a typo.</p>
      <Link href="/">Go to the homepage</Link>
    </main>
  );
}
