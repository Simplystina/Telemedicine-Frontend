import { FiMenu as FiMenuIcon } from "react-icons/fi";
import { usePatientProfile } from "@/features/patients/hooks/usePatient";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { displayName, initialsOf } from "@shared/utils/identity";
import NotificationBell from "@/features/notifications/components/NotificationBell";

function TopNavigation({ onMenuClick }: { onMenuClick: () => void }) {
    const authUser = useAuthStore((s) => s.user);
    const { data: profile } = usePatientProfile();
    const name = displayName(profile, authUser);
    return (
        <header className="h-16 bg-white border-b border-neutral-200 flex items-center justify-between px-4 lg:px-8 shrink-0 sticky top-0 z-20">
            {/* Mobile Menu Button */}
            <div className="flex items-center lg:hidden">
                <button
                    onClick={onMenuClick}
                    className="p-2 -ml-2 rounded-lg text-neutral-600 hover:bg-neutral-100"
                >
                    <FiMenuIcon className="w-6 h-6" />
                </button>
            </div>

            <div className="flex-1 lg:flex-none flex items-center justify-end lg:justify-between w-full space-x-4 lg:space-x-0">

                {/* Search Bar (Optional, can be hidden on mobile) */}
                <div className="hidden lg:flex max-w-md w-full ml-4">
                    {/* Placeholder for search if needed */}
                </div>

                {/* Right side icons */}
                <div className="flex items-center space-x-4">
                    <NotificationBell to="/patient/notifications" />

                    {/* User Avatar */}
                    <div className="flex items-center space-x-3 border-l border-neutral-200 pl-4 ml-2">
                        <div className="hidden md:block text-right">
                            <p className="text-sm font-poppins font-semibold text-neutral-900">{name}</p>
                            <p className="text-xs font-poppins text-neutral-500">Patient</p>
                        </div>
                        <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold font-poppins">
                            {initialsOf(name)}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}

export default TopNavigation;
