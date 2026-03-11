import { useState, useEffect } from 'react';
import { getResults } from '../api/client';
import { LoadingSpinner, ScorePill, EmptyState } from '../components/UIComponents';
import { HiOutlineClipboardDocumentList, HiOutlineFunnel } from 'react-icons/hi2';

export default function Results() {
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modelFilter, setModelFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [expandedId, setExpandedId] = useState(null);

    const fetchResults = async () => {
        setLoading(true);
        try {
            const params = {};
            if (modelFilter) params.model_name = modelFilter;
            if (categoryFilter) params.category = categoryFilter;
            params.limit = 100;
            const res = await getResults(params);
            setResults(res.data.results || []);
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    useEffect(() => { fetchResults(); }, []);

    const handleFilter = () => { fetchResults(); };

    // Get unique models and categories
    const uniqueModels = [...new Set(results.map(r => r.model_name))];
    const uniqueCategories = [...new Set(results.map(r => r.category).filter(Boolean))];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-white">Evaluation Results</h1>
                <p className="text-dark-400 mt-1">Browse and filter all evaluation results</p>
            </div>

            {/* Filters */}
            <div className="card">
                <div className="flex items-center gap-3 mb-4">
                    <HiOutlineFunnel className="w-5 h-5 text-dark-400" />
                    <h3 className="text-sm font-semibold text-dark-200">Filters</h3>
                </div>
                <div className="flex flex-wrap gap-4">
                    <input
                        className="input-field max-w-xs"
                        placeholder="Filter by model name..."
                        value={modelFilter}
                        onChange={(e) => setModelFilter(e.target.value)}
                    />
                    <input
                        className="input-field max-w-xs"
                        placeholder="Filter by category..."
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                    />
                    <button className="btn-primary" onClick={handleFilter}>Apply</button>
                    <button className="btn-secondary" onClick={() => { setModelFilter(''); setCategoryFilter(''); setTimeout(fetchResults, 0); }}>
                        Clear
                    </button>
                </div>
            </div>

            {/* Results Table */}
            {loading ? (
                <LoadingSpinner text="Loading results..." />
            ) : results.length === 0 ? (
                <EmptyState
                    icon={HiOutlineClipboardDocumentList}
                    title="No Results Yet"
                    description="Run prompts or benchmarks to see evaluation results here."
                />
            ) : (
                <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-dark-700">
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Model</th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Prompt</th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Category</th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Score</th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Accuracy</th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Similarity</th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Hallucination</th>
                                    <th className="text-right py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {results.map((r) => (
                                    <>
                                        <tr
                                            key={r.evaluation_id}
                                            className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors cursor-pointer"
                                            onClick={() => setExpandedId(expandedId === r.evaluation_id ? null : r.evaluation_id)}
                                        >
                                            <td className="py-3 px-4 font-medium text-white text-sm">{r.model_name}</td>
                                            <td className="py-3 px-4 text-dark-300 text-sm max-w-[200px] truncate">{r.prompt_text}</td>
                                            <td className="py-3 px-4">
                                                {r.category && <span className="badge-blue">{r.category}</span>}
                                            </td>
                                            <td className="py-3 px-4 text-center"><ScorePill score={r.scores.final_score} /></td>
                                            <td className="py-3 px-4 text-center"><ScorePill score={r.scores.accuracy} /></td>
                                            <td className="py-3 px-4 text-center"><ScorePill score={r.scores.similarity} /></td>
                                            <td className="py-3 px-4 text-center"><ScorePill score={r.scores.hallucination_risk} invert /></td>
                                            <td className="py-3 px-4 text-right text-dark-400 text-sm">{r.response_time_ms}ms</td>
                                        </tr>
                                        {expandedId === r.evaluation_id && (
                                            <tr key={`exp-${r.evaluation_id}`}>
                                                <td colSpan="8" className="p-4 bg-dark-800/30">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <div>
                                                            <h4 className="text-xs font-semibold text-dark-400 uppercase mb-2">Response</h4>
                                                            <div className="bg-dark-900 rounded-lg p-3 max-h-40 overflow-y-auto">
                                                                <p className="text-sm text-dark-200 whitespace-pre-wrap">{r.response_text}</p>
                                                            </div>
                                                        </div>
                                                        {r.expected_answer && (
                                                            <div>
                                                                <h4 className="text-xs font-semibold text-dark-400 uppercase mb-2">Expected</h4>
                                                                <div className="bg-dark-900 rounded-lg p-3 max-h-40 overflow-y-auto">
                                                                    <p className="text-sm text-emerald-300 whitespace-pre-wrap">{r.expected_answer}</p>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="p-4 border-t border-dark-700 text-sm text-dark-400">
                        Showing {results.length} results
                    </div>
                </div>
            )}
        </div>
    );
}
