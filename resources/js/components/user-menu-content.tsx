import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    ExternalLink,
    LogOut,
    Settings,
    Smartphone,
} from 'lucide-react';
import {
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { usePwaInstall } from '@/hooks/use-pwa-install';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import type { User } from '@/types';

type Props = {
    user: User;
};

export function UserMenuContent({ user }: Props) {
    const { analyticsDashboardUrl } = usePage().props;
    const cleanup = useMobileNavigation();
    const { canInstall, isStandalone, installApp } = usePwaInstall();

    const handleLogout = () => {
        cleanup();
        router.flushAll();
    };

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <UserInfo user={user} showEmail={true} />
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                {analyticsDashboardUrl && (
                    <DropdownMenuItem asChild className="sm:hidden">
                        <a
                            href={analyticsDashboardUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={cleanup}
                            className="flex w-full cursor-pointer items-center justify-between"
                        >
                            <span className="flex items-center">
                                <BarChart3 className="mr-2" />
                                Dashboard Analitik
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                        </a>
                    </DropdownMenuItem>
                )}
                {canInstall && !isStandalone && (
                    <DropdownMenuItem
                        className="cursor-pointer"
                        onSelect={() => {
                            cleanup();
                            void installApp();
                        }}
                    >
                        <Smartphone className="mr-2" />
                        Pasang Aplikasi
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                    <Link
                        className="block w-full cursor-pointer"
                        href={edit()}
                        prefetch
                        onClick={cleanup}
                    >
                        <Settings className="mr-2" />
                        Pengaturan Akun
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
                <Link
                    className="block w-full cursor-pointer"
                    href={logout()}
                    as="button"
                    onClick={handleLogout}
                    data-test="logout-button"
                >
                    <LogOut className="mr-2" />
                    Keluar
                </Link>
            </DropdownMenuItem>
        </>
    );
}
