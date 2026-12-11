import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { authApi } from "../api/authApi";
import { useAuthStore } from "../store/useAuthStore";
import { disableGoogleAutoSelect } from "../google";
import { removePushSubscription } from "@/features/notifications/push";
import type { LoginCredentials, PatientRegisterPayload, DoctorRegisterPayload, AuthUser, AuthResponse } from "@/types";

export const useAuth = () => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { setUser, setRefreshToken, logout: clearStore } = useAuthStore();

    const handleSession = (data: AuthResponse) => {
        if (data.user.role === 'admin') {
            // Don't reveal that an admin portal exists (or where): behave like a failed login.
            toast.error('Invalid email or password.');
            return;
        }
        setUser({ ...data.user, token: data.accessToken } as AuthUser);
        setRefreshToken(data.refreshToken);
        toast.success('Signed in successfully!');
        navigate(data.user.role === 'doctor' ? '/doctor' : '/patient');
    };

    const loginMutation = useMutation({
        mutationFn: (credentials: LoginCredentials) => authApi.login(credentials),
        onSuccess: handleSession,
    });

    const googleLoginMutation = useMutation({
        mutationFn: (idToken: string) => authApi.googleLogin(idToken),
        onSuccess: handleSession,
    });

    const registerPatientMutation = useMutation({
        mutationFn: (payload: PatientRegisterPayload) => authApi.registerPatient(payload),
        onSuccess: () => {
            toast.success('Account created! Please check your email to verify your account.');
            navigate('/auth/login');
        }
    });

    const registerDoctorMutation = useMutation({
        mutationFn: (payload: DoctorRegisterPayload) => authApi.registerDoctor(payload),
        onSuccess: () => {
            toast.success('Registration successful! Please check your email to verify your account.');
            navigate('/auth/login');
        }
    });
    
    const forgotPasswordMutation = useMutation({
        mutationFn: (email: string) => authApi.forgotPassword(email),
    });

    const resetPasswordMutation = useMutation({
        mutationFn: (payload: { token: string; password: string }) => authApi.resetPassword(payload),
        onSuccess: () => {
            toast.success('Password reset successfully!');
        },
    });

    const verifyEmailMutation = useMutation({
        mutationFn: (token: string) => authApi.verifyEmail(token),
    });

    const resendVerificationMutation = useMutation({
        mutationFn: (email: string) => authApi.resendVerification(email),
    });

    const logout = (redirectTo = '/auth/login') => {
        // End the server-side refresh sessions (best effort: offline or an expired token still signs out locally).
        const accessToken = useAuthStore.getState().user?.token;
        if (accessToken) {
            // Order matters: drop this device's push subscription first (it needs the token), then end the session.
            removePushSubscription(accessToken)
                .catch(() => { })
                .then(() => authApi.logout(accessToken))
                .catch(() => { });
        }
        disableGoogleAutoSelect();
        // Clearing the token also disconnects the messaging socket (SocketProvider reacts to it).
        clearStore();
        queryClient.clear();
        navigate(redirectTo);
    };

    return {
        login: loginMutation.mutateAsync,
        isLoggingIn: loginMutation.isPending,
        loginError: loginMutation.error as any,
        
        googleLogin: googleLoginMutation.mutateAsync,

        registerPatient: registerPatientMutation.mutateAsync,
        isRegisteringPatient: registerPatientMutation.isPending,
        registerPatientError: registerPatientMutation.error as any,

        registerDoctor: registerDoctorMutation.mutateAsync,
        isRegisteringDoctor: registerDoctorMutation.isPending,
        registerDoctorError: registerDoctorMutation.error as any,

        forgotPassword: forgotPasswordMutation.mutateAsync,
        isSendingReset: forgotPasswordMutation.isPending,
        forgotPasswordError: forgotPasswordMutation.error as any,

        resetPassword: resetPasswordMutation.mutateAsync,
        isResettingPassword: resetPasswordMutation.isPending,
        resetPasswordError: resetPasswordMutation.error as any,

        verifyEmail: verifyEmailMutation.mutateAsync,
        isVerifying: verifyEmailMutation.isPending,
        verifyError: verifyEmailMutation.error as any,
        verifySuccess: verifyEmailMutation.isSuccess,

        resendVerification: resendVerificationMutation.mutateAsync,
        isResending: resendVerificationMutation.isPending,
        resendSuccess: resendVerificationMutation.isSuccess,

        logout
    };
};
