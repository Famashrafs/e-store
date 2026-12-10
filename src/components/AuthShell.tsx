import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Logo from "./Logo";

/**
 * Full-height frame shared by sign in, forgot password and reset password.
 * The brand panel and the form panel each take half the viewport on desktop,
 * and the panel stacks above the form on a phone. Nothing floats on empty
 * background: both columns reach the edges.
 */
export interface AuthShellProps {
  eyebrow: string;
  headline: string;
  note: string;
  children: ReactNode;
}

export default function AuthShell({
  eyebrow,
  headline,
  note,
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen w-full bg-cream lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative flex flex-col justify-between overflow-hidden bg-night px-7 pb-8 pt-9 sm:px-12 lg:min-h-screen lg:px-16 lg:pb-14 lg:pt-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-gold/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-gold/15 blur-2xl"
        />

        <Link to="/" className="relative block w-fit">
          <Logo
            tone="light"
            className="h-[42px] w-[140px] object-contain lg:h-[48px] lg:w-[160px]"
          />
        </Link>

        <div className="relative mt-10 lg:mt-0">
          <p className="m-0 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
            {eyebrow}
          </p>
          <h1 className="m-0 mt-4 max-w-[15ch] text-[clamp(2rem,4.4vw,3.6rem)] font-black leading-[0.96] tracking-[-0.03em] text-on-night">
            {headline}
          </h1>
          <span aria-hidden="true" className="mt-6 block h-0.5 w-16 bg-gold" />
          <p className="m-0 mt-5 max-w-[34ch] text-sm leading-relaxed text-on-night/70 sm:text-base">
            {note}
          </p>
        </div>

        <div className="relative mt-10 hidden items-end justify-between lg:flex">
          <img
            src="/brand/mark-a.svg"
            alt=""
            aria-hidden="true"
            className="h-14 w-14 -rotate-6"
          />
          <span className="text-[0.55rem] font-bold uppercase tracking-[0.22em] text-on-night/55">
            Store
          </span>
        </div>
      </aside>

      <main className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-16 lg:py-16">
        <div className="w-full max-w-[430px]">{children}</div>
      </main>
    </div>
  );
}
