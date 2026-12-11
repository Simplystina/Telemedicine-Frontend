import { Link, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiHome } from "react-icons/fi";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import Logo from "./Logo";

const guestLinks = [
  { label: "How it works", to: "/#how-it-works" },
  { label: "Services", to: "/#services" },
  { label: "Plans", to: "/#plans" },
  { label: "Contact", to: "/#contact" },
];

const patientLinks = [
  { label: "Appointments", to: "/patient/appointments" },
  { label: "Messages", to: "/patient/messages" },
  { label: "Find a doctor", to: "/patient/browse-doctors" },
  { label: "Settings", to: "/patient/settings" },
];

const doctorLinks = [
  { label: "Appointments", to: "/doctor/appointments" },
  { label: "Messages", to: "/doctor/messages" },
  { label: "Patients", to: "/doctor/patients" },
  { label: "Profile", to: "/doctor/profile" },
];

/** Shown for any address that doesn't exist (and for admin pages a visitor may not see). */
export default function NotFoundPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  // Signed-in users go to their own dashboard; everyone else to the landing page.
  const role = user?.role === "doctor" || user?.role === "patient" ? user.role : null;
  const homePath = role ? `/${role}` : "/";
  const homeLabel = role ? "Go to my dashboard" : "Go to home page";
  const links = role === "doctor" ? doctorLinks : role === "patient" ? patientLinks : guestLinks;

  // History length is 1 when the user opened this address directly (nothing to go back to).
  const canGoBack = window.history.length > 1;

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-linear-to-b from-primary-50 via-white to-white">
      {/* Soft background glows */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-primary-200/50 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 -z-10 h-96 w-96 rounded-full bg-primary-300/30 blur-3xl" />

      <header className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <Logo size={36} />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
        <p className="font-archivo text-[7rem] font-bold leading-none tracking-tight text-transparent bg-linear-to-b from-primary-500 to-primary-700 bg-clip-text sm:text-[10rem]">
          404
        </p>

        {/* Heartbeat line: a flatline with one pulse, drawn on load */}
        <svg viewBox="0 0 320 40" className="mt-2 h-8 w-64 sm:w-80" fill="none" aria-hidden="true">
          <path
            d="M0 20 H110 L125 20 L135 4 L150 36 L162 12 L170 20 H320"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1}
            className="text-primary-500 motion-safe:animate-draw-line motion-reduce:[stroke-dashoffset:0]"
          />
        </svg>

        <h1 className="mt-6 font-archivo text-2xl font-bold text-neutral-900 sm:text-3xl">
          This page isn't feeling well
        </h1>
        <p className="mt-3 max-w-md font-poppins text-sm leading-relaxed text-neutral-600 sm:text-base">
          We couldn't find what you were looking for. It may have moved, or the address may be typed wrong.
        </p>

        <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:max-w-md sm:flex-row">
          <Link
            to={homePath}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 font-poppins text-sm font-semibold text-white shadow-lg shadow-primary-500/25 transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/30"
          >
            <FiHome aria-hidden="true" /> {homeLabel}
          </Link>
          {canGoBack && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 font-poppins text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/20"
            >
              <FiArrowLeft aria-hidden="true" /> Go back
            </button>
          )}
        </div>

        <nav aria-label="Helpful links" className="mt-10">
          <p className="font-poppins text-xs font-semibold uppercase tracking-wider text-neutral-400">
            {role ? "Jump to" : "Or try"}
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {links.map((l) => {
              const cls =
                "inline-flex min-h-11 items-center rounded-full border border-primary-100 bg-white px-4 font-poppins text-sm font-medium text-primary-700 transition-colors hover:border-primary-300 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400";
              return (
                <li key={l.to}>
                  {/* Hash links use a plain anchor so the browser scrolls to the section after loading the page */}
                  {l.to.includes("#") ? (
                    <a href={l.to} className={cls}>{l.label}</a>
                  ) : (
                    <Link to={l.to} className={cls}>{l.label}</Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </main>
  );
}
