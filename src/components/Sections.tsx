import Image from "next/image";
import { site } from "@/lib/site";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
} from "./Icons";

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
