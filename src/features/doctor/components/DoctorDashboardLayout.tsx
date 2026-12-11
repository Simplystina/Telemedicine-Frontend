import { useState } from "react";
import { Outlet } from "react-router-dom";
import PushOptIn from "@/features/notifications/components/PushOptIn";
import DoctorSidebar from "./DoctorSidebar";
import DoctorTopNavigation from "./DoctorTopNavigation";

function DoctorDashboardLayout() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    return (
        <div className="flex h-screen bg-neutral-50 w-full overflow-hidden">
            {/* Desktop Sidebar */}
            <DoctorSidebar />

            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-neutral-900/50 z-40 lg:hidden"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Mobile Sidebar Drawer */}
            <div
                className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out lg:hidden ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                <DoctorSidebar className="flex" onClose={() => setIsMobileMenuOpen(false)} />
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <DoctorTopNavigation onMenuClick={() => setIsMobileMenuOpen(true)} />

                {/* Scrollable Page Content */}
                <main className="flex-1 overflow-y-auto p-4 lg:p-8">
                    <div className="max-w-7xl mx-auto animate-fade-in-up">
                        <PushOptIn />
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}

export default DoctorDashboardLayout;
