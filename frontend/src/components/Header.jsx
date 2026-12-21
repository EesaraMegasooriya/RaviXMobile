import React, { useState } from "react";
import { Menu, X, ShoppingCart } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import Logo from "../assets/logo.webp";
import ThemeToggle from "./ThemeToggle";

function Header() {
  const [menuLocation, setMenuLocation] = useState(null);
  const location = useLocation();
  const mobileOpen = menuLocation === location;

  const links = [
    { name: "Home", href: "/" },
    { name: "Shop", href: "/shop" },
    { name: "Categories", href: "/categories" },
    { name: "About", href: "/about" },
    { name: "Contact", href: "/contact" },
  ];

  const isActive = (href) =>
    href === "/" ? location.pathname === "/" : location.pathname.startsWith(href);

  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-line bg-page/95 backdrop-blur-sm">
      <nav className="mx-auto flex h-20 max-w-[1360px] items-center justify-between px-6 md:px-10">
        <Link to="/" className="flex items-center gap-3">
          <img src={Logo} alt="RaviX Logo" className="h-10 w-10 rounded-xl object-contain" />
          <span className="text-lg font-bold leading-none text-ink">
            Ravi<span className="text-accent">X</span>
          </span>
        </Link>

        {/* Desktop menu */}
        <ul className="hidden items-center gap-9 md:flex">
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.name}>
                <Link
                  to={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`text-sm font-medium transition-colors ${
                    active ? "text-accent" : "text-muted hover:text-ink"
                  }`}
                >
                  {link.name}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Actions */}
        <div className="flex items-center gap-3 sm:gap-5">
          <ThemeToggle />
          <Link
            to="/shop"
            aria-label="Browse shop"
            className="text-secondary transition-colors hover:text-accent"
          >
            <ShoppingCart size={21} strokeWidth={2} />
          </Link>

          <button
            onClick={() => setMenuLocation(mobileOpen ? null : location)}
            className="text-secondary transition-colors hover:text-accent md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden border-t border-line bg-page transition-[max-height] duration-200 ease-out md:hidden ${
          mobileOpen ? "max-h-80" : "max-h-0 border-t-0"
        }`}
      >
        <ul className="flex flex-col px-6">
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.name} className="border-b border-line last:border-none">
                <Link
                  to={link.href}
                  className={`block py-4 text-base font-medium ${
                    active ? "text-accent" : "text-muted hover:text-ink"
                  }`}
                >
                  {link.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </header>
  );
}

export default Header;
