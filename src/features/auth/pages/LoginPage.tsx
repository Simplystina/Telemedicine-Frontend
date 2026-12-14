import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { loginSchema, type LoginFormData } from '../validation/schemas';
import FormInput from '../components/FormInput';
import PasswordInput from '../components/PasswordInput';
import { FaUser, FaUserMd } from "react-icons/fa";
import { FiLogIn, FiArrowRight, FiMail, FiLock } from "react-icons/fi";
import { useAuth } from '../hooks/useAuth';
import { useAuthStore } from '../store/useAuthStore';
import AuthLayout from '../components/AuthLayout';
import AuthHeader from '../components/AuthHeader';
import AuthButton from '../components/AuthButton';
import { AuthAlert } from '../components/AuthStatus';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { GOOGLE_CLIENT_ID } from '../google';
import { useResendVerification } from '../hooks/useResendVerification';

function LoginPage() {
    const [role, setRole] = useState<'patient' | 'doctor'>('patient');
    const { login, isLoggingIn, loginError, logout } = useAuth();
    const user = useAuthStore((state) => state.user);
    const navigate = useNavigate();
    // Set when the backend says the account's email is not verified yet (401).
    const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
    const resend = useResendVerification();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: '',
            rememberMe: false,
        },
    });

    const onSubmit = async (data: LoginFormData) => {
        setUnverifiedEmail(null);
        try {
            await login({ email: data.email, password: data.password });
        } catch (error: any) {
            const message: string = error?.response?.data?.message || error?.message || '';
            if (error?.response?.status === 401 && message.toLowerCase().includes('not verified')) {
                setUnverifiedEmail(data.email);
            }
        }
    };

    const fullName = user ? [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email : null;
    const dashboardPath = user ? `/${user.role}` : null;

    const roleButton = (value: 'patient' | 'doctor', label: string, icon: React.ReactNode) => (
        <button
            type="button"
            onClick={() => setRole(value)}
            aria-pressed={role === value}
            className={`flex-1 flex items-center justify-center gap-2 min-h-11 rounded-lg font-poppins text-sm font-semibold transition-all ${role === value
                ? 'bg-white text-primary-600 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-700'
                }`}
        >
            {icon}
            <span>{label}</span>
        </button>
    );

    return (
        <AuthLayout>
            {user && (
                <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <p className="font-poppins text-sm font-semibold text-primary-900">
                            Already signed in as {fullName}
                        </p>
                        <p className="font-poppins text-xs text-primary-600 mt-0.5 capitalize">
                            {user.role} account
                        </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            onClick={() => { logout(); }}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-primary-200 text-xs font-semibold font-poppins text-primary-700 hover:bg-primary-100 transition-colors"
                        >
                            <FiLogIn className="w-3.5 h-3.5" />
                            Switch account
                        </button>
                        <button
                            onClick={() => navigate(dashboardPath!)}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary-500 text-white text-xs font-semibold font-poppins hover:bg-primary-600 transition-colors"
                        >
                            Go to dashboard
                            <FiArrowRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            )}

            <AuthHeader title="Welcome back" subtitle="Sign in to access your appointments, messages and records." />

            {unverifiedEmail && (
                <div role="alert" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="font-poppins text-sm font-medium text-amber-900">
                        Your email is not verified yet. We usually send a link when you sign up, so check your inbox and spam folder.
                    </p>
                    {resend.result && (
                        <p role="status" className={`font-poppins text-sm font-medium ${resend.result.kind === 'error' ? 'text-red-700' : 'text-green-800'}`}>
                            {resend.result.message}
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={() => void resend.send(unverifiedEmail)}
                        disabled={resend.isSending || resend.cooldown > 0}
                        className="min-h-10 rounded-lg bg-amber-600 px-4 font-poppins text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
                    >
                        {resend.isSending ? 'Sending…' : resend.cooldown > 0 ? `Send again in ${resend.cooldown}s` : 'Resend verification email'}
                    </button>
                </div>
            )}

            {loginError && !unverifiedEmail && (
                <div>
                    <AuthAlert>
                        {loginError.response?.data?.message || loginError.message || 'Login failed. Please check your credentials.'}
                    </AuthAlert>
                </div>
            )}

            {/* Role Selector */}
            <div className="flex p-1 bg-neutral-200 rounded-xl" role="group" aria-label="Account type">
                {roleButton('patient', 'Patient', <FaUser className="w-3.5 h-3.5" />)}
                {roleButton('doctor', 'Doctor', <FaUserMd className="w-4 h-4" />)}
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <FormInput
                    label="Email"
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    icon={<FiMail className="h-5 w-5" />}
                    error={errors.email?.message}
                    {...register('email')}
                />

                <PasswordInput
                    label="Password"
                    id="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    icon={<FiLock className="h-5 w-5" />}
                    error={errors.password?.message}
                    {...register('password')}
                />

                <div className="flex items-center justify-between">
                    <label className="flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            {...register('rememberMe')}
                            className="w-4 h-4 rounded accent-primary-500"
                        />
                        <span className="ml-2 font-poppins text-sm text-neutral-700">Remember me</span>
                    </label>
                    <Link
                        to="/auth/forgot-password"
                        className="py-3 -my-3 font-poppins text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors"
                    >
                        Forgot password?
                    </Link>
                </div>

                <AuthButton isLoading={isLoggingIn} loadingText="Signing in...">
                    Sign in
                </AuthButton>
            </form>

            {GOOGLE_CLIENT_ID && (
                <>
                    <div className="flex items-center gap-4" role="separator">
                        <div className="h-px flex-1 bg-neutral-200" />
                        <span className="font-poppins text-sm text-neutral-500">or</span>
                        <div className="h-px flex-1 bg-neutral-200" />
                    </div>
                    <GoogleSignInButton />
                </>
            )}

            <p className="text-center font-poppins text-sm text-neutral-500">
                Don't have an account?{' '}
                <Link to="/auth/signup" className="font-semibold text-neutral-900 hover:text-primary-600 transition-colors">
                    Sign up
                </Link>
            </p>
        </AuthLayout>
    );
}

export default LoginPage;
