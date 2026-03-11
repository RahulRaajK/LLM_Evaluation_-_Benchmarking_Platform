import { useState, useEffect } from 'react';
import { getLeaderboard } from '../api/client';
import { LoadingSpinner, EmptyState, ScoreBar } from '../components/UIComponents';
import { HiOutlineTrophy } from 'react-icons/hi2';
import {
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

export default function Leaderboard() {
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                const res = await getLeaderboard();
                setLeaderboard(res.data.leaderboard || []);
            } catch (err) { console.error(err); }
            setLoading(false);
        }
        fetchData();
    }, []);

    if (loading) return <LoadingSpinner text="Loading leaderboard..." />;

    if (leaderboard.length === 0) {
        return (
            <div className="space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Model Leaderboard</h1>
                    <p className="text-dark-400 mt-1">Ranked model comparison across all evaluations</p>
                </div>
                <EmptyState
                    icon={HiOutlineTrophy}
                    title="No Rankings Yet"
                    description="Run evaluations to populate the leaderboard."
                />
            </div>
        );
    }

    // Radar chart data
    const radarData = [
        { metric: 'Accuracy', ...Object.fromEntries(leaderboard.map(m => [m.model_name, Math.round(m.avg_accuracy * 100)])) },
        { metric: 'Similarity', ...Object.fromEntries(leaderboard.map(m => [m.model_name, Math.round(m.avg_similarity * 100)])) },
        { metric: 'Factuality', ...Object.fromEntries(leaderboard.map(m => [m.model_name, Math.round((1 - m.avg_hallucination) * 100)])) },
        { metric: 'Completeness', ...Object.fromEntries(leaderboard.map(m => [m.model_name, Math.round(m.avg_completeness * 100)])) },
        { metric: 'Relevance', ...Object.fromEntries(leaderboard.map(m => [m.model_name, Math.round(m.avg_relevance * 100)])) },
    ];

    // Bar chart data
    const barData = leaderboard.map(m => ({
        name: m.model_name.split(':')[0],
        'Final Score': Math.round(m.avg_final_score * 100),
        'Accuracy': Math.round(m.avg_accuracy * 100),
        'Factuality': Math.round((1 - m.avg_hallucination) * 100),
    }));

    const getRankStyle = (rank) => {
        if (rank === 1) return 'from-amber-500/20 to-amber-600/5 border-amber-500/40';
        if (rank === 2) return 'from-slate-400/20 to-slate-500/5 border-slate-400/40';
        if (rank === 3) return 'from-orange-600/20 to-orange-700/5 border-orange-600/40';
        return 'from-dark-800/50 to-dark-900/50 border-dark-700/50';
    };

    const getRankBadge = (rank) => {
        if (rank === 1) return '🥇';
        if (rank === 2) return '🥈';
        if (rank === 3) return '🥉';
        return `#${rank}`;
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-white">Model Leaderboard</h1>
                <p className="text-dark-400 mt-1">Ranked model comparison across all evaluations</p>
            </div>

            {/* Rankings */}
            <div className="space-y-4">
                {leaderboard.map((model) => (
                    <div
                        key={model.model_name}
                        className={`card bg-gradient-to-r ${getRankStyle(model.rank)} border`}
                    >
                        <div className="flex items-center gap-6">
                            <div className="text-3xl font-bold min-w-[3rem] text-center">{getRankBadge(model.rank)}</div>
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-3">
                                    <h3 className="text-xl font-bold text-white">{model.model_name}</h3>
                                    <span className={`badge ${model.model_type === 'cloud' ? 'badge-purple' : 'badge-blue'}`}>
                                        {model.model_type}
                                    </span>
                                    <span className="text-sm text-dark-400">{model.total_evaluations} evaluations</span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                                    <ScoreBar score={model.avg_final_score} label="Final Score" color="primary" />
                                    <ScoreBar score={model.avg_accuracy} label="Accuracy" color="green" />
                                    <ScoreBar score={model.avg_similarity} label="Similarity" color="blue" />
                                    <ScoreBar score={1 - model.avg_hallucination} label="Factuality" color="purple" />
                                    <ScoreBar score={model.avg_completeness} label="Completeness" color="yellow" />
                                    <ScoreBar score={model.avg_relevance} label="Relevance" color="primary" />
                                </div>
                            </div>
                            <div className="text-right">
                                <p className={`text-4xl font-bold ${model.avg_final_score >= 0.7 ? 'text-emerald-400' : model.avg_final_score >= 0.4 ? 'text-amber-400' : 'text-red-400'}`}>
                                    {Math.round(model.avg_final_score * 100)}%
                                </p>
                                <p className="text-xs text-dark-400 mt-1">{model.avg_response_time_ms}ms avg</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Radar Chart */}
                <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-4">Multi-Metric Comparison</h3>
                    <ResponsiveContainer width="100%" height={350}>
                        <RadarChart data={radarData}>
                            <PolarGrid stroke="#334155" />
                            <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                            {leaderboard.map((model, i) => (
                                <Radar
                                    key={model.model_name}
                                    name={model.model_name}
                                    dataKey={model.model_name}
                                    stroke={CHART_COLORS[i % CHART_COLORS.length]}
                                    fill={CHART_COLORS[i % CHART_COLORS.length]}
                                    fillOpacity={0.15}
                                    strokeWidth={2}
                                />
                            ))}
                            <Legend
                                wrapperStyle={{ color: '#e2e8f0', fontSize: '12px' }}
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }}
                                labelStyle={{ color: '#e2e8f0' }}
                            />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>

                {/* Bar Chart Comparison */}
                <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-4">Score Comparison</h3>
                    <ResponsiveContainer width="100%" height={350}>
                        <BarChart data={barData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                            <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }}
                                labelStyle={{ color: '#e2e8f0' }}
                            />
                            <Legend wrapperStyle={{ color: '#e2e8f0', fontSize: '12px' }} />
                            <Bar dataKey="Final Score" fill="#6366f1" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="Accuracy" fill="#10b981" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="Factuality" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
