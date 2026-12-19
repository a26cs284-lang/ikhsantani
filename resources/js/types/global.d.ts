import type { Auth } from '@/types/auth';
import type { NavCounts, StoreInfo } from '@/types/ikhsantani';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            store: StoreInfo;
            navCounts: NavCounts | null;
            analyticsDashboardUrl: string | null;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
