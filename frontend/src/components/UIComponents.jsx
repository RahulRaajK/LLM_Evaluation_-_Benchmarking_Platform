export function ScoreBar({ score, label, color = 'primary' }) {
    const percentage = Math.round(score * 100);
    const colorMap = {
        primary: 'from-primary-500 to-primary-400',
        green: 'from-emerald-500 to-emerald-400',
        red: 'from-red-500 to-red-400',
        yellow: 'from-amber-500 to-amber-400',
        blue: 'from-blue-500 to-blue-400',
        purple: 'from-purple-500 to-purple-400',
    };

    return (
        <div className="space-y-1.5">
            <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-dark-300">{label}</span>
                <span className="text-xs font-bold text-dark-100">{percentage}%</span>
            </div>
            <div className="w-full h-2 bg-dark-800 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full bg-gradient-to-r ${colorMap[color]} transition-all duration-700 ease-out`}
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </div>
    );
}

export function ScorePill({ score, invert = false }) {
    const value = invert ? 1 - score : score;
    const percentage = Math.round(value * 100);
    let colorClass = 'bg-emerald-500/10 text-emerald-400';
    if (percentage < 40) colorClass = 'bg-red-500/10 text-red-400';
    else if (percentage < 70) colorClass = 'bg-amber-500/10 text-amber-400';

    return (
        <span className={`score-pill ${colorClass}`}>
            {percentage}%
        </span>
    );
}

export function LoadingSpinner({ size = 'md', text = 'Loading...' }) {
    const sizes = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' };
    return (
        <div className="flex flex-col items-center justify-center gap-3 py-12">
            <div className={`${sizes[size]} border-2 border-dark-600 border-t-primary-500 rounded-full animate-spin`} />
            <span className="text-sm text-dark-400">{text}</span>
        </div>
    );
}

export function EmptyState({ icon: Icon, title, description, action }) {
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
            {Icon && <Icon className="w-16 h-16 text-dark-600 mb-4" />}
            <h3 className="text-lg font-semibold text-dark-200 mb-2">{title}</h3>
            <p className="text-dark-400 text-sm max-w-md mb-6">{description}</p>
            {action}
        </div>
    );
}

export function StatusBadge({ status }) {
    const map = {
        online: { label: 'Online', class: 'badge-green' },
        offline: { label: 'Offline', class: 'badge-red' },
        local: { label: 'Local', class: 'badge-blue' },
        cloud: { label: 'Cloud', class: 'badge-purple' },
    };
    const conf = map[status] || { label: status, class: 'badge-blue' };
    return <span className={conf.class}>{conf.label}</span>;
}
