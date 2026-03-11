import { useState, useEffect } from 'react';
import { getDashboardStats, getOllamaStatus } from '../api/client';
import { LoadingSpinner, StatusBadge } from '../components/UIComponents';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { HiOutlineBeaker, HiOutlineCpuChip, HiOutlineClipboardDocumentList, HiOutlineClock } from 'react-icons/hi2';

const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

export default function Dashboard() {
    const [stats, setStats] = useState(null);
    const [ollamaStatus, setOllamaStatus] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                const [statsRes, statusRes] = await Promise.all([
                    getDashboardStats(),
                    getOllamaStatus(),
                ]);
                setStats(statsRes.data);
                setOllamaStatus(statusRes.data);
            } catch (err) {
                console.error('Failed to fetch dashboard data:', err);
            }
            setLoading(false);
        }
        fetchData();
    }, []);

    if (loading) return <LoadingSpinner text="Loading dashboard..." />;

    const statCards = [
        { label: 'Models Tested', value: stats?.total_models || 0, icon: HiOutlineCpuChip, color: 'from-primary-500 to-primary-600' },
        { label: 'Prompts Run', value: stats?.total_prompts || 0, icon: HiOutlineBeaker, color: 'from-purple-500 to-purple-600' },
        { label: 'Evaluations', value: stats?.total_evaluations || 0, icon: HiOutlineClipboardDocumentList, color: 'from-cyan-500 to-cyan-600' },
        { label: 'Avg Response', value: `${stats?.avg_response_time_ms || 0}ms`, icon: HiOutlineClock, color: 'from-amber-500 to-amber-600' },
    ];

    const recentData = (stats?.recent_evaluations || []).map((r, i) => ({
        name: `#${i + 1}`,
        model: r.model_name,
        score: Math.round((r.final_score || 0) * 100),
        hallucination: Math.round((r.hallucination_risk || 0) * 100),
    }));

    const pieData = [
        { name: 'Avg Score', value: Math.round((stats?.avg_final_score || 0) * 100) },
        { name: 'Remaining', value: 100 - Math.round((stats?.avg_final_score || 0) * 100) },
    ];

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Dashboard</h1>
                    <p className="text-dark-400 mt-1">LLM Evaluation & Benchmarking Overview</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-sm text-dark-400">Ollama:</span>
                    <StatusBadge status={ollamaStatus?.status || 'offline'} />
                    {ollamaStatus?.status === 'online' && (
                        <span className="text-xs text-dark-400">{ollamaStatus.model_count} models</span>
                    )}
                </div>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((card) => (
                    <div key={card.label} className="stat-card group">
                        <div className="relative z-10 flex items-center justify-between">
                            <div>
                                <p className="text-dark-400 text-sm font-medium">{card.label}</p>
                                <p className="text-3xl font-bold text-white mt-1">{card.value}</p>
                            </div>
                            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center
                              opacity-80 group-hover:opacity-100 transition-opacity`}>
                                <card.icon className="w-6 h-6 text-white" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Score Overview */}
                <div className="card lg:col-span-2">
                    <h3 className="text-lg font-semibold text-white mb-4">Recent Evaluations</h3>
                    {recentData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={recentData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                                <YAxis stroke="#94a3b8" fontSize={12} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }}
                                    labelStyle={{ color: '#e2e8f0' }}
                                />
                                <Bar dataKey="score" fill="#6366f1" radius={[6, 6, 0, 0]} name="Score %" />
                                <Bar dataKey="hallucination" fill="#ef4444" radius={[6, 6, 0, 0]} name="Hallucination %" />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex items-center justify-center h-[300px] text-dark-400">
                            <p>No evaluations yet. Run a prompt to see data here.</p>
                        </div>
                    )}
                </div>

                {/* Avg Score Gauge */}
                <div className="card flex flex-col items-center justify-center">
                    <h3 className="text-lg font-semibold text-white mb-4">Average Score</h3>
                    <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                            <Pie
                                data={pieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={70}
                                outerRadius={90}
                                startAngle={180}
                                endAngle={0}
                                paddingAngle={2}
                                dataKey="value"
                            >
                                <Cell fill="#6366f1" />
                                <Cell fill="#1e293b" />
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="-mt-16 text-center">
                        <p className="text-4xl font-bold text-white">{pieData[0].value}%</p>
                        <p className="text-sm text-dark-400">Overall Performance</p>
                    </div>

                    <div className="mt-6 w-full space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-dark-400">Hallucination Rate</span>
                            <span className="font-semibold text-red-400">{Math.round((stats?.avg_hallucination || 0) * 100)}%</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="card">
                <h3 className="text-lg font-semibold text-white mb-4">Recent Activity</h3>
                {(stats?.recent_evaluations || []).length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-dark-700">
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Model</th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Prompt</th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Score</th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Hallucination</th>
                                    <th className="text-right py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.recent_evaluations.map((r, i) => (
                                    <tr key={i} className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors">
                                        <td className="py-3 px-4 font-medium text-white text-sm">{r.model_name}</td>
                                        <td className="py-3 px-4 text-dark-300 text-sm">{r.prompt_text}</td>
                                        <td className="py-3 px-4 text-center">
                                            <span className={`score-pill ${r.final_score >= 0.7 ? 'bg-emerald-500/10 text-emerald-400' : r.final_score >= 0.4 ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
                                                {Math.round(r.final_score * 100)}%
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span className={`score-pill ${r.hallucination_risk <= 0.3 ? 'bg-emerald-500/10 text-emerald-400' : r.hallucination_risk <= 0.6 ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
                                                {Math.round(r.hallucination_risk * 100)}%
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-right text-dark-400 text-sm">{r.timestamp}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-dark-400 text-center py-8">No activity yet. Start testing prompts!</p>
                )}
            </div>
        </div>
    );
}
