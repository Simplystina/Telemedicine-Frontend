import type { ReactNode } from 'react';
import Logo from '@/shared/components/Logo';
import AuthShowcase from './AuthShowcase';

interface AuthLayoutProps {
    children: ReactNode;
}

/**
 * Shared shell for every auth screen.
 * - lg and up: two equal columns. Left = brand panel (photo fills it, 16px inset on all sides);
 *   right = form centred in its half.
 * - below lg: brand panel is not rendered visually; one centred form column with a compact logo on top.
 */
function AuthLayout({ children }: AuthLayoutProps) {
    return (
        <div className="grid min-h-dvh w-full grid-cols-1 bg-white lg:grid-cols-2">
            <AuthShowcase />

            <main className="flex items-center justify-center px-5 py-8 lg:px-12 lg:py-10">
                <div className="w-full max-w-md space-y-6 animate-fade-in-up">
                    {/* Brand for small screens (the brand panel is hidden there) */}
                    <Logo size={36} className="lg:hidden" />

                    {children}
                </div>
            </main>
        </div>
    );
}

export default AuthLayout;
