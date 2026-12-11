import { Link } from "react-router-dom";
import logoMark from "@/assets/logo.png";

type LogoProps = {
    /** "light" for white/light backgrounds (indigo wordmark), "dark" for dark backgrounds (white wordmark). */
    variant?: "light" | "dark";
    /** Icon size in px (explicit width/height prevent layout shift). */
    size?: number;
    className?: string;
    onClick?: () => void;
};

/** The one official Likita24 logo: icon + wordmark. Used by the navbar, footer and auth pages. */
function Logo({ variant = "light", size = 40, className = "", onClick }: LogoProps) {
    return (
        <Link
            to="/"
            onClick={onClick}
            aria-label="Likita24 home"
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 ${className}`}
        >
            <img src={logoMark} alt="" width={size} height={size} style={{ width: size, height: size }} />
            <span
                className={`font-archivo text-xl font-bold leading-none tracking-tight ${variant === "dark" ? "text-white" : "text-primary-500"
                    }`}
            >
                Likita24
            </span>
        </Link>
    );
}

export default Logo;
