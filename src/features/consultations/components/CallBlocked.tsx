import { FiClock } from "react-icons/fi";

/** Full-screen notice shown instead of the call when the server won't let this person in. */
export default function CallBlocked({ message, onBack }: { message: string; onBack: () => void }) {
    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-neutral-950 px-8 text-center font-poppins">
            <div className="w-20 h-20 rounded-full bg-amber-900/40 flex items-center justify-center mb-6">
                <FiClock className="w-9 h-9 text-amber-400" />
            </div>
            <h2 className="text-xl font-archivo font-bold text-white mb-2">You can't join this call</h2>
            <p className="text-neutral-400 text-sm max-w-sm">{message}</p>
            <button
                onClick={onBack}
                className="mt-6 px-6 py-2.5 bg-white text-neutral-900 rounded-lg font-semibold hover:bg-neutral-100 transition-colors"
            >
                Back to Appointments
            </button>
        </div>
    );
}
