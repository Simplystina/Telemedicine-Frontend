import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi";
import Logo from "@/shared/components/Logo";
import { Container } from "./Section";

const navLinks = [
    { name: "How It Works", href: "#how-it-works" },
    { name: "Services", href: "#services" },
    { name: "Testimonials", href: "#testimonials" },
    { name: "Plans", href: "#plans" },
    { name: "FAQ", href: "#faq" },
    { name: "Contact", href: "#contact" },
];

const MENU_ID = "mobile-menu";

/**
 * Floats as a glass bar over the hero image, then becomes a solid white sticky bar
 * once the page has scrolled past the hero.
 */
const Navbar = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [solid, setSolid] = useState(false);
    const [activeId, setActiveId] = useState<string | null>(null);
    const closeBtnRef = useRef<HTMLButtonElement>(null);

    const closeMenu = () => setIsMobileMenuOpen(false);

    useEffect(() => {
        const onScroll = () => {
            const hero = document.getElementById("hero");
            const threshold = (hero?.offsetHeight ?? 400) - 80;
            setSolid(window.scrollY > threshold);
            if (window.scrollY < 120) setActiveId(null);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, []);

    // Scroll-spy
    useEffect(() => {
        const sections = navLinks
            .map((l) => document.getElementById(l.href.slice(1)))
            .filter((el): el is HTMLElement => !!el);
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) setActiveId(entry.target.id);
                });
            },
            { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
        );
        sections.forEach((s) => observer.observe(s));
        return () => observer.disconnect();
    }, []);

    // Mobile menu: Escape closes, body scroll locked, closes if the viewport grows to desktop
    useEffect(() => {
        if (!isMobileMenuOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setIsMobileMenuOpen(false);
        };
        const mq = window.matchMedia("(min-width: 1024px)");
        const onChange = () => mq.matches && setIsMobileMenuOpen(false);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        closeBtnRef.current?.focus();
        document.addEventListener("keydown", onKey);
        mq.addEventListener("change", onChange);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", onKey);
            mq.removeEventListener("change", onChange);
        };
    }, [isMobileMenuOpen]);

    const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";

    return (
        <header className="fixed inset-x-0 top-0 z-50">
            {/* Solid background layer (kept separate so the header itself has no filter and the fullscreen menu can be fixed) */}
            <div
                aria-hidden="true"
                className={`absolute inset-0 border-b border-primary-100 bg-white/85 shadow-sm shadow-primary-500/10 backdrop-blur-md transition-opacity duration-200 ${solid ? "opacity-100" : "opacity-0"
                    }`}
            />

            <Container className="relative">
                <nav aria-label="Main" className="flex h-16 items-center justify-between lg:grid lg:h-18 lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
                    <Logo size={36} variant={solid ? "light" : "dark"} />

                    {/* Desktop links: plain text */}
                    <div className="hidden items-center gap-1 lg:flex">
                        {navLinks.map((link) => {
                            const active = activeId === link.href.slice(1);
                            const tone = solid
                                ? active
                                    ? "text-primary-600"
                                    : "text-slate-600 hover:text-primary-600"
                                : active
                                    ? "text-white"
                                    : "text-white/80 hover:text-white";
                            return (
                                <a
                                    key={link.name}
                                    href={link.href}
                                    aria-current={active ? "location" : undefined}
                                    className={`rounded-full px-3 py-2 font-inter text-sm font-medium transition-colors ${ring} ${tone}`}
                                >
                                    {link.name}
                                </a>
                            );
                        })}
                    </div>

                    {/* Desktop actions */}
                    <div className="hidden items-center justify-end gap-3 lg:flex">
                        <Link
                            to="/auth/login"
                            className={`rounded-full px-3 py-2 font-inter text-sm font-medium transition-colors ${ring} ${solid ? "text-slate-600 hover:text-primary-600" : "text-white/90 hover:text-white"
                                }`}
                        >
                            Login
                        </Link>
                        <Link
                            to="/auth/signup"
                            className={`inline-flex h-11 items-center justify-center rounded-full px-5 font-inter text-sm font-semibold transition-colors ${ring} ${solid
                                ? "bg-primary-500 text-white hover:bg-primary-600"
                                : "bg-white text-primary-700 hover:bg-primary-50"
                                }`}
                        >
                            Get Started
                        </Link>
                    </div>

                    {/* Hamburger (glass circle on the hero) */}
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen(true)}
                        className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors lg:hidden ${ring} ${solid
                            ? "text-slate-700 hover:bg-primary-50"
                            : "border border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25"
                            }`}
                        aria-label="Open menu"
                        aria-expanded={isMobileMenuOpen}
                        aria-controls={MENU_ID}
                    >
                        <FiMenu className="h-6 w-6" aria-hidden="true" />
                    </button>
                </nav>
            </Container>

            {/* Full-screen mobile menu on an indigo backdrop */}
            <div
                id={MENU_ID}
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                onClick={closeMenu}
                className={`fixed inset-0 z-60 overflow-y-auto bg-primary-950/95 backdrop-blur-sm transition-[opacity,visibility] duration-200 lg:hidden ${isMobileMenuOpen ? "visible opacity-100" : "invisible opacity-0"
                    }`}
            >
                <Container className="flex min-h-full flex-col">
                    <div className="flex h-16 shrink-0 items-center justify-between">
                        <Logo size={36} variant="dark" onClick={closeMenu} />
                        <button
                            ref={closeBtnRef}
                            type="button"
                            onClick={closeMenu}
                            aria-label="Close menu"
                            className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25 ${ring}`}
                        >
                            <FiX className="h-6 w-6" aria-hidden="true" />
                        </button>
                    </div>

                    <ul className="mt-4">
                        {navLinks.map((link) => {
                            const active = activeId === link.href.slice(1);
                            return (
                                <li key={link.name}>
                                    <a
                                        href={link.href}
                                        onClick={closeMenu}
                                        className={`flex min-h-14 items-center rounded-xl px-3 font-archivo text-xl font-semibold transition-colors ${ring} ${active ? "bg-white/10 text-white" : "text-white/85 hover:bg-white/10 hover:text-white"
                                            }`}
                                    >
                                        {link.name}
                                    </a>
                                </li>
                            );
                        })}
                    </ul>

                    <div className="mt-auto space-y-3 border-t border-white/15 pb-6 pt-5" onClick={(e) => e.stopPropagation()}>
                        <Link
                            to="/auth/login"
                            onClick={closeMenu}
                            className={`flex h-12 w-full items-center justify-center rounded-full border border-white/40 font-inter text-base font-semibold text-white transition-colors hover:bg-white/10 ${ring}`}
                        >
                            Login
                        </Link>
                        <Link
                            to="/auth/signup"
                            onClick={closeMenu}
                            className={`flex h-12 w-full items-center justify-center rounded-full bg-white font-inter text-base font-semibold text-primary-700 transition-colors hover:bg-primary-50 ${ring}`}
                        >
                            Get Started
                        </Link>
                    </div>
                </Container>
            </div>
        </header>
    );
};

export default Navbar;
