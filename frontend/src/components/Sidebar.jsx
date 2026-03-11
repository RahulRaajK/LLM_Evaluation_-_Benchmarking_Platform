import { NavLink } from 'react-router-dom';
import {
    HiOutlineHome, HiOutlineBeaker, HiOutlineChartBar,
    HiOutlineExclamationTriangle, HiOutlineFolder, HiOutlineClipboardDocumentList,
    HiOutlineTrophy, HiOutlineChevronLeft, HiOutlineChevronRight
} from 'react-icons/hi2';

const navItems = [
    { path: '/', icon: HiOutlineHome, label: 'Dashboard' },
    { path: '/prompt-tester', icon: HiOutlineBeaker, label: 'Prompt Tester' },
    { path: '/benchmark', icon: HiOutlineChartBar, label: 'Benchmark' },
    { path: '/hallucination', icon: HiOutlineExclamationTriangle, label: 'Hallucination' },
    { path: '/datasets', icon: HiOutlineFolder, label: 'Datasets' },
    { path: '/results', icon: HiOutlineClipboardDocumentList, label: 'Results' },
    { path: '/leaderboard', icon: HiOutlineTrophy, label: 'Leaderboard' },
];

export default function Sidebar({ isOpen, onToggle }) {
    return (
        <aside className={`fixed left-0 top-0 h-full z-40 transition-all duration-300 ${isOpen ? 'w-72' : 'w-20'} glass`}>
            <div className="flex flex-col h-full">
                {/* Header */}
                <div className="p-6 border-b border-dark-700/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-bold text-lg">⚡</span>
                        </div>
                        {isOpen && (
                            <div className="overflow-hidden">
                                <h1 className="text-lg font-bold text-white leading-tight">LLM Bench</h1>
                                <p className="text-xs text-dark-400">Evaluation Platform</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 py-4 px-3 space-y-1">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === '/'}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                ${isActive
                                    ? 'bg-primary-600/20 text-primary-400 border border-primary-500/30'
                                    : 'text-dark-300 hover:bg-dark-800/60 hover:text-dark-100'
                                }`
                            }
                        >
                            <item.icon className="w-5 h-5 flex-shrink-0" />
                            {isOpen && <span className="font-medium text-sm">{item.label}</span>}
                        </NavLink>
                    ))}
                </nav>

                {/* Toggle & Footer */}
                <div className="p-4 border-t border-dark-700/50">
                    <button
                        onClick={onToggle}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl
                       bg-dark-800/60 hover:bg-dark-700/60 text-dark-300 hover:text-dark-100
                       transition-all duration-200"
                    >
                        {isOpen ? (
                            <>
                                <HiOutlineChevronLeft className="w-4 h-4" />
                                <span className="text-xs">Collapse</span>
                            </>
                        ) : (
                            <HiOutlineChevronRight className="w-4 h-4" />
                        )}
                    </button>
                </div>
            </div>
        </aside>
    );
}
