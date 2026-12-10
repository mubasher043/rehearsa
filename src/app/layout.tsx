import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Rehearsa: AI interview practice",
  description: "Practice interviews out loud, get scored, and tailor your résumé to every job.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geist.variable} font-sans antialiased`}>
        <header className="border-b border-line">
          <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3 text-sm">
            <Link href="/" className="text-base font-semibold">
              <span className="text-brand">●</span> Rehearsa
            </Link>
            <Link href="/mock" className="text-muted hover:text-fg">Mock interview</Link>
            <Link href="/resume" className="text-muted hover:text-fg">Résumé builder</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
