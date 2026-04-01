'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';


const navItems = [
    { href: '/', label: 'Dashboard', icon: '📊' },
    { href: '/guests', label: 'Guests', icon: '👥' },
    { href: '/alerts', label: 'Alerts', icon: '🔔' },
    { href: '/operations', label: 'Operations', icon: '🏢' },
    { href: '/operations/maintenance', label: 'Maintenance', icon: '🔧', indent: true },
    { href: '/operations/staff', label: 'Staff', icon: '👷', indent: true },
    { href: '/operations/inventory', label: 'Inventory', icon: '📦', indent: true },
    { href: '/operations/forecast', label: 'Forecast', icon: '📈', indent: true },
    { href: '/briefing', label: 'Staff Briefing', icon: '📋' },
];

export default function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="w-64 bg-gray-900 text-white min-h-screen p-6 flex flex-col">
            {/* Logo */}
            <div className="mb-10">
                <h1 className="text-2xl font-bold">☕ Selam AI</h1>
                <p className="text-gray-400 text-sm mt-1">
                    Resort Intelligence Dashboard
                </p>
            </div>

            {/* Navigation */}
            {navItems.map((item) => (
                <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                        'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                        (item as any).indent && 'ml-4 py-2',
                        pathname === item.href
                            ? 'bg-amber-600 text-white'
                            : 'text-gray-300 hover:bg-gray-800 hover:text-white',
                    )}
                >
                    <span className={`${(item as any).indent ? 'text-base' : 'text-xl'}`}>
                        {item.icon}
                    </span>
                    <span className={`font-medium ${(item as any).indent ? 'text-sm' : ''}`}>
                        {item.label}
                    </span>
                </Link>
            ))}

            {/* Footer */}
            <div className="pt-6 border-t border-gray-700">
                <p className="text-gray-500 text-xs">Jebena Labs © 2026</p>
                <p className="text-gray-600 text-xs">Hackathon Edition</p>
            </div>
        </aside>
    );
}