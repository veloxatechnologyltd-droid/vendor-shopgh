import Image from "next/image";
import { localPhone, site } from "@/lib/site";
import {
  ArrowDownIcon,
  CardIcon,
  CartIcon,
  ChevronIcon,
  FacebookIcon,
  InstagramIcon,
  PhoneIcon,
  PinIcon,
  ShieldIcon,
  TikTokIcon,
  TruckIcon,
  WhatsAppIcon,
} from "./Icons";

const waLink = site.whatsapp
  ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hello ${site.name}, I'd like to make an enquiry.`)}`
  : null;

export function Hero() {
  return (
    <section className="px-4 pt-4 md:pt-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand via-brand to-brand-dark px-5 py-7 text-white shadow-lg shadow-brand/25 md:px-10 md:py-12">
        {/* Decorative shapes */}
        <span aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -bottom-20 right-24 size-44 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -left-10 bottom-6 size-24 rounded-full bg-blue/25 blur-xl" />

        <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide ring-1 ring-white/25">
              <TruckIcon className="size-4" /> {site.hero.eyebrow}
            </p>
            <h1 className="mt-3 max-w-xl text-[2rem] font-extrabold leading-[1.1] md:text-5xl">{site.hero.title}</h1>
            <p className="mt-3 max-w-lg text-[15px] text-white/90 md:text-lg">{site.hero.text}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="#products"
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-extrabold uppercase tracking-wide text-brand shadow-md transition active:scale-[0.98] hover:bg-cream"
              >
                Shop now <ArrowDownIcon className="size-4" />
              </a>
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-3 font-bold ring-1 ring-white/40 transition hover:bg-white/25"
                >
                  <WhatsAppIcon className="size-5" /> Ask us
                </a>
              )}
            </div>
          </div>
          <div className="hidden md:block">
            <div className="grid size-56 place-items-center rounded-full bg-white shadow-2xl ring-8 ring-white/20 lg:size-64">
              <Image src="/logo.png" alt="" width={256} height={256} priority className="size-[88%]" />
            </div>
          </div>
        </div>
      </div>

      {/* Highlights */}
      <ul className="mt-3 grid grid-cols-3 gap-2 md:mt-4 md:gap-4">
        {[
          { Icon: TruckIcon, title: "Nationwide delivery", text: "Anywhere in Ghana" },
          { Icon: CardIcon, title: "No payment online", text: "Order now, confirm by phone" },
          { Icon: ShieldIcon, title: "Quality products", text: "At fair, honest prices" },
        ].map(({ Icon, title, text }) => (
          <li key={title} className="flex flex-col items-center gap-1.5 rounded-2xl bg-cream px-2 py-3 text-center md:flex-row md:gap-3 md:px-4 md:text-left">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-brand shadow-sm md:size-11">
              <Icon className="size-5 md:size-6" />
            </span>
            <span>
              <span className="block text-xs font-bold leading-tight text-ink md:text-sm">{title}</span>
              <span className="hidden text-xs text-muted md:block">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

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

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 px-4 pt-12 md:pt-16">
      <SectionTitle eyebrow="Got questions?" title="Frequently asked questions" />
      <div className="mx-auto mt-6 max-w-3xl space-y-2">
        {site.faqs.map((f) => (
          <details key={f.q} className="group rounded-2xl border border-line bg-white shadow-sm open:ring-2 open:ring-brand/20">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 font-bold text-ink [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronIcon className="size-5 shrink-0 text-brand transition group-open:rotate-180" />
            </summary>
            <p className="px-4 pb-4 text-[15px] leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>

      {waLink && (
        <div className="mx-auto mt-6 flex max-w-3xl flex-col items-center gap-3 rounded-3xl bg-navy px-5 py-6 text-center text-white md:flex-row md:justify-between md:text-left">
          <div>
            <p className="text-lg font-extrabold">Still have a question?</p>
            <p className="text-sm text-white/75">Chat with us on WhatsApp. We&apos;re happy to help.</p>
          </div>
          <a
            href={waLink}
            target="_blank"
            rel="noopener"
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-[#25D366] px-5 py-3 font-bold text-white shadow-md transition active:scale-[0.98]"
          >
            <WhatsAppIcon className="size-5" /> Chat on WhatsApp
          </a>
        </div>
      )}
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
    <footer id="contact" className="mt-14 scroll-mt-24 bg-navy text-white/80">
      <div className="h-1.5 bg-gradient-to-r from-brand via-brand-dark to-blue" />
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-[1.4fr_1fr_1fr] md:py-14">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid size-14 place-items-center rounded-full bg-white">
              <Image src="/logo.png" alt="" width={56} height={56} className="size-[90%]" />
            </span>
            <div>
              <p className="text-lg font-extrabold uppercase tracking-wide text-white">{site.name}</p>
              <p className="text-sm text-white/70">{site.tagline}</p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">{site.about}</p>
          {socials.length > 0 && (
            <div className="mt-5 flex gap-2">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener"
                  aria-label={label}
                  className="grid size-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-brand"
                >
                  <Icon className="size-5" />
                </a>
              ))}
            </div>
          )}
        </div>

        <nav aria-label="Footer">
          <p className="text-sm font-bold uppercase tracking-wider text-white">Shop</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a href="#products" className="hover:text-brand">All products</a></li>
            <li><a href="#how" className="hover:text-brand">How ordering works</a></li>
            <li><a href="#faq" className="hover:text-brand">FAQ</a></li>
            {waLink && (
              <li>
                <a href={waLink} target="_blank" rel="noopener" className="hover:text-brand">Track my order</a>
              </li>
            )}
          </ul>
        </nav>

        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-white">Contact us</p>
          <ul className="mt-3 space-y-3 text-sm">
            {site.whatsapp && (
              <>
                <li>
                  <a href={waLink!} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-brand">
                    <WhatsAppIcon className="size-5 text-[#25D366]" /> WhatsApp: {localPhone(site.whatsapp)}
                  </a>
                </li>
                <li>
                  <a href={`tel:+${site.whatsapp}`} className="flex items-center gap-2 hover:text-brand">
                    <PhoneIcon className="size-5 text-brand" /> Call: {localPhone(site.whatsapp)}
                  </a>
                </li>
              </>
            )}
            <li className="flex items-center gap-2">
              <PinIcon className="size-5 text-brand" /> {site.location}
            </li>
            <li className="flex items-center gap-2">
              <TruckIcon className="size-5 text-brand" /> Delivery across Ghana
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-white/60 md:flex-row">
          <p>© {year} {site.name}. All rights reserved.</p>
          <p>Prices in Ghana Cedis (GH₵). No payment is taken on this website.</p>
        </div>
      </div>
    </footer>
  );
}
