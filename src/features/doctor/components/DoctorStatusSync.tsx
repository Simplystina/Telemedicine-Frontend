import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Doctor } from '@/types';

/**
 * Listens for the API's "doctor not approved / suspended" 403s (dispatched by the axios layer)
 * and updates the cached profile so the banner and locked pages change straight away.
 */
export default function DoctorStatusSync() {
    const qc = useQueryClient();

    useEffect(() => {
        const onStatus = (e: Event) => {
            const status = (e as CustomEvent<Doctor['status']>).detail;
            if (status) {
                qc.setQueryData<Doctor>(['my-doctor-profile'], (p) =>
                    p ? { ...p, status, isVerified: status === 'verified' } : p
                );
            }
            qc.invalidateQueries({ queryKey: ['my-doctor-profile'] });
        };
        window.addEventListener('doctor-status', onStatus);
        return () => window.removeEventListener('doctor-status', onStatus);
    }, [qc]);

    return null;
}
