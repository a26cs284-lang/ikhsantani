import type { LucideIcon } from 'lucide-react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { HTMLAttributes } from 'react';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

export default function AppearanceToggleTab({
    className = '',
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    const { appearance, updateAppearance } = useAppearance();

    const tabs: { value: Appearance; icon: LucideIcon; label: string }[] = [
        { value: 'light', icon: Sun, label: 'Terang' },
        { value: 'dark', icon: Moon, label: 'Gelap' },
        { value: 'system', icon: Monitor, label: 'Otomatis' },
    ];

    return (
        <div
            className={cn(
                'inline-flex gap-1 rounded-xl border border-[#E5DFD2] bg-[#F7F4EE] p-1 dark:border-white/10 dark:bg-white/[0.04]',
                className,
            )}
            {...props}
        >
            {tabs.map(({ value, icon: Icon, label }) => (
                <button
                    key={value}
                    type="button"
                    onClick={() => updateAppearance(value)}
                    className={cn(
                        'flex items-center rounded-lg px-3.5 py-2 transition-all',
                        appearance === value
                            ? 'bg-[#0B1B15] font-semibold text-[#FAF7F0] shadow-xs dark:border dark:border-[#C8A96A]/35 dark:bg-[#C8A96A]/20 dark:text-[#E8D2A0]'
                            : 'text-[#4E5752] hover:bg-white/70 hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:bg-white/[0.06] dark:hover:text-[#FAF7F0]',
                    )}
                >
                    <Icon
                        className={cn(
                            '-ml-0.5 h-4 w-4',
                            appearance === value
                                ? 'text-[#E5C98E]'
                                : 'text-[#7A6234] dark:text-[#C8A96A]',
                        )}
                    />
                    <span className="ml-1.5 text-sm">{label}</span>
                </button>
            ))}
        </div>
    );
}
