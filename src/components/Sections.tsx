import Image from "next/image";
import { site } from "@/lib/site";
import {
  CartIcon,
  FacebookIcon,
  InstagramIcon,
  PhoneIcon,
  TikTokIcon,
  TruckIcon,
} from "./Icons";

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 px-4 pt-12 md:pt-16">
      <SectionTitle eyebrow="Simple & fast" title="How ordering works" />
      <ol className="mt-6 grid gap-3 md:grid-cols-3 md:gap-5">
        {site.steps.map((s, i) => {
          const Icon = [CartIcon, PhoneIcon, TruckIcon][i] ?? CartIcon;
          return (
            <li key={s.title} className="relative flex items-start gap-4 rounded-3xl border border-line bg-white p-4 shadow-sm md:flex-col md:p-6">
              <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand">
                <Icon className="size-6" />
                <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-navy text-xs font-extrabold text-white">
                  {i + 1}
                </span>
              </span>
              <div>
                <h3 className="font-extrabold text-ink md:text-lg">{s.title}</h3>
                <p className="mt-0.5 text-sm text-muted">{s.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="text-center">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
      <h2 className="mt-1 text-2xl font-extrabold text-ink md:text-3xl">{title}</h2>
    </div>
  );
}

export function Footer() {
  const socials = [
    { href: site.social.facebook, label: "Facebook", Icon: FacebookIcon },
    { href: site.social.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: site.social.tiktok, label: "TikTok", Icon: TikTokIcon },
  ].filter((s) => s.href);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 bg-navy text-white/75">
      <div className="h-1 bg-gradient-to-r from-brand via-brand-dark to-blue" />
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 py-6 text-center md:flex-row md:justify-between md:text-left">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white">
            <Image src="/logo.png" alt="" width={44} height={44} className="size-[90%]" />
          </span>
          <div>
            <p className="font-extrabold uppercase tracking-wide text-white">{site.name}</p>
            <p className="text-xs">{site.tagline}</p>
          </div>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
          <a href="#products" className="hover:text-brand">Shop</a>
          <a href="#how" className="hover:text-brand">How it works</a>
        </nav>

        {socials.length > 0 && (
          <div className="flex gap-2">
            {socials.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener"
                aria-label={label}
                className="grid size-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-brand"
              >
                <Icon className="size-5" />
              </a>
            ))}
          </div>
        )}
      </div>
      <p className="border-t border-white/10 px-5 py-3 text-center text-xs text-white/55">
        © {year} {site.name}. All rights reserved.
      </p>
    </footer>
  );
}
