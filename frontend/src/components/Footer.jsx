import { Link } from "react-router-dom";
import { MapPin, Phone, Mail } from "lucide-react";
import Logo from "../assets/logo.webp";

function Footer() {
  const FacebookIcon = () => (
    <svg viewBox="0 0 24 24" className="w-[16px] h-[16px]" fill="currentColor">
      <path d="M22 12a10 10 0 1 0-11.6 9.9v-7h-2.5V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.5v2h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z" />
    </svg>
  );

  const InstagramIcon = () => (
    <svg viewBox="0 0 24 24" className="w-[16px] h-[16px]" fill="none">
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
    </svg>
  );

  const TikTokIcon = () => (
    <svg viewBox="0 0 24 24" className="w-[16px] h-[16px]" fill="currentColor">
      <path d="M16.6 5.2c-.7-.8-1.1-1.9-1.1-3.2h-3.1v13.1c0 1.4-1.1 2.5-2.5 2.5s-2.5-1.1-2.5-2.5 1.1-2.5 2.5-2.5c.3 0 .6.1.8.2V9.6c-.3 0-.5-.1-.8-.1-3.1 0-5.6 2.5-5.6 5.6s2.5 5.6 5.6 5.6 5.6-2.5 5.6-5.6V8.6c1.3.9 2.8 1.4 4.4 1.5V7c-1.3-.1-2.4-.7-3.3-1.8z" />
    </svg>
  );

  const socials = [
    {
      label: "Facebook",
      href: "https://www.facebook.com/share/17Z9s6hGNH/",
      Icon: FacebookIcon,
    },
    {
      label: "TikTok",
      href: "https://www.tiktok.com/@ravix.mobile.lk",
      Icon: TikTokIcon,
    },
    {
      label: "Instagram",
      href: "https://www.instagram.com/ravixmobile.lk?igsh=eXMweXdhbmRsdjRt",
      Icon: InstagramIcon,
    },
  ];

  return (
    <footer className="relative bg-page border-t border-line text-ink overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(rgb(var(--ink)/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(var(--ink)/0.035)_1px,transparent_1px)] bg-[size:64px_64px] opacity-60 pointer-events-none" />

      {/* Just two blocks now - brand/socials and contact - so nothing needs
          to collapse through an awkward multi-column grid on mobile. */}
      <div className="relative max-w-[1360px] mx-auto px-6 md:px-10 py-10 md:py-14 flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={Logo}
              alt="RaviX Logo"
              className="w-10 h-10 rounded-xl object-contain border border-line"
            />
            <div>
              <h2 className="text-ink font-bold text-lg leading-none">
                Ravi<span className="text-accent">X</span>
              </h2>
              <p className="mt-1.5 text-[10px] tracking-[0.3em] text-muted uppercase">
                Mobile Accessories
              </p>
            </div>
          </Link>

          <p className="mt-4 text-sm text-muted leading-relaxed">
            Premium mobile accessories at honest prices. Fast delivery, trusted
            service, lifetime support.
          </p>

          <div className="mt-4 flex gap-2.5">
            {socials.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="w-9 h-9 rounded-full border border-line flex items-center justify-center text-ink hover:text-accent hover:border-accent/40 transition"
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 text-sm text-muted md:items-end md:text-right">
          <a href="tel:0703280480" className="flex items-center gap-2.5 hover:text-accent transition md:flex-row-reverse">
            <Phone size={15} className="text-accent shrink-0" />
            070 328 0480
          </a>
          <a
            href="mailto:ravixmobile.lk@gmail.com"
            className="flex items-center gap-2.5 hover:text-accent transition md:flex-row-reverse"
          >
            <Mail size={15} className="text-accent shrink-0" />
            <span className="break-all">ravixmobile.lk@gmail.com</span>
          </a>
          <span className="flex items-center gap-2.5 md:flex-row-reverse">
            <MapPin size={15} className="text-accent shrink-0" />
            Gampaha, Sri Lanka
          </span>
        </div>
      </div>

      <div className="relative border-t border-line">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-muted">
          <p>
            © {new Date().getFullYear()} RaviX Mobile Accessories. All rights
            reserved.
          </p>
          <p>
            Crafted with{" "}
            <a
              href="https://www.nexonick.com"
              target="_blank"
              rel="noreferrer"
              className="text-accent hover:underline"
            >
              nexonick Solutions
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;