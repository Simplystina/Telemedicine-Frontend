import doctor from "@/assets/doctor.webp"
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import { Container } from "./Section";

// Gentle fade-up on load; disabled automatically for reduced-motion users.
const reveal = "motion-safe:opacity-0 motion-safe:animate-fade-in-up";

function Header() {
    return (
        // Full-bleed hero panel; the navbar floats over its top edge
        <div id="hero" className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-primary-950">
            {/* Background photo. On desktop it fills the right 70% and fades into the indigo panel;
                it is scaled up slightly to crop the light border baked into the source file. */}
            <img
                src={doctor}
                alt="Smiling doctor in a white coat"
                fetchPriority="high"
                decoding="async"
                width={775}
                height={652}
                className="absolute inset-0 -z-20 h-full w-full scale-110 object-cover object-[center_20%] lg:left-[30%] lg:w-[70%] lg:scale-105 lg:object-[center_18%]"
            />
            {/* Overlay, darkest where the text sits */}
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-primary-950/80 lg:bg-transparent lg:bg-linear-to-r lg:from-primary-950 lg:from-30% lg:via-primary-950/70 lg:via-50% lg:to-primary-950/10" />

            <Container className="flex flex-1 flex-col justify-center pt-24 pb-14 lg:pt-20 lg:pb-12">
                <div className={`${reveal} max-w-lg`}>
                    <h1 className="font-archivo text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl">
                        Reduce Unnecessary Hospital Visits
                    </h1>

                    <p className="mt-5 font-inter text-base leading-relaxed text-white/80 sm:text-lg">
                        Get expert medical advice from the comfort of your home with Likita24. Skip the waiting rooms and connect with qualified healthcare professionals instantly.
                    </p>

                    <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                        <Link
                            to="/auth/signup"
                            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-white px-7 font-inter text-base font-semibold text-primary-700 transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-950 sm:w-auto"
                        >
                            Book a Consultation
                        </Link>
                        <a
                            href="#how-it-works"
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-inter text-base font-medium text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                            How it works
                            <FiArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                    </div>
                </div>
            </Container>
        </div>
    )
}

export default Header
