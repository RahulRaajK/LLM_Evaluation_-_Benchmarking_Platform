import { useState, useEffect } from 'react';
import { getAvailableModels, getDatasets, runBenchmark } from '../api/client';
import { LoadingSpinner, ScoreBar, StatusBadge } from '../components/UIComponents';
import { HiOutlinePlay, HiOutlineChartBar } from 'react-icons/hi2';

export default function BenchmarkRunner() {
    const [models, setModels] = useState([]);
    const [datasets, setDatasets] = useState([]);
    const [selectedModels, setSelectedModels] = useState([]);
    const [selectedDataset, setSelectedDataset] = useState(null);
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [initLoading, setInitLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                const [modelsRes, datasetsRes] = await Promise.all([
                    getAvailableModels(),
                    getDatasets(),
                ]);
                setModels(modelsRes.data.models || []);
                setDatasets(datasetsRes.data.datasets || []);
            } catch (err) {
                console.error(err);
            }
            setInitLoading(false);
        }
        fetchData();
    }, []);

    const toggleModel = (name) => {
        setSelectedModels(prev =>
            prev.includes(name) ? prev.filter(m => m !== name) : [...prev, name]
        );
    };

    const handleRunBenchmark = async () => {
        if (!selectedDataset || selectedModels.length === 0) return;
        setLoading(true);
        setResults(null);
        try {
            const res = await runBenchmark({
                dataset_id: selectedDataset,
                models: selectedModels,
            });
            setResults(res.data);
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    if (initLoading) return <LoadingSpinner text="Loading benchmark setup..." />;

    // Aggregate scores by model from results
    const modelAggregates = {};
    if (results) {
        results.results.forEach(item => {
            item.models.forEach(m => {
                if (!m.success) return;
                if (!modelAggregates[m.model]) {
                    modelAggregates[m.model] = { total: 0, accuracy: 0, similarity: 0, hallucination: 0, completeness: 0, relevance: 0, final: 0, time: 0 };
                }
                const agg = modelAggregates[m.model];
                agg.total++;
                agg.accuracy += m.scores.accuracy;
                agg.similarity += m.scores.similarity;
                agg.hallucination += m.scores.hallucination_risk;
                agg.completeness += m.scores.completeness;
                agg.relevance += m.scores.relevance;
                agg.final += m.scores.final_score;
                agg.time += m.response_time_ms;
            });
        });
        Object.values(modelAggregates).forEach(agg => {
            if (agg.total > 0) {
                agg.accuracy /= agg.total;
                agg.similarity /= agg.total;
                agg.hallucination /= agg.total;
                agg.completeness /= agg.total;
                agg.relevance /= agg.total;
                agg.final /= agg.total;
                agg.time = Math.round(agg.time / agg.total);
            }
        });
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-white">Benchmark Runner</h1>
                <p className="text-dark-400 mt-1">Run batch tests across multiple models and datasets</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Dataset Selection */}
                <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-4">Select Dataset</h3>
                    {datasets.length === 0 ? (
                        <p className="text-dark-400 text-sm py-4 text-center">No datasets yet. Create one in the Datasets page.</p>
                    ) : (
                        <div className="space-y-2">
                            {datasets.map(ds => (
                                <button
                                    key={ds.dataset_id}
                                    onClick={() => setSelectedDataset(ds.dataset_id)}
                                    className={`w-full text-left p-4 rounded-xl transition-all duration-200
                    ${selectedDataset === ds.dataset_id
                                            ? 'bg-primary-600/20 border border-primary-500/30'
                                            : 'bg-dark-800/40 border border-transparent hover:bg-dark-800/80'
                                        }`}
                                >
                                    <p className="font-semibold text-white">{ds.name}</p>
                                    <p className="text-xs text-dark-400 mt-1">{ds.item_count} questions · {ds.description}</p>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Model Selection */}
                <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-4">Select Models</h3>
                    {models.length === 0 ? (
                        <p className="text-dark-400 text-sm py-4 text-center">No models available. Is Ollama running?</p>
                    ) : (
                        <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
                            {models.map(model => (
                                <label
                                    key={model.name}
                                    className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all
                    ${selectedModels.includes(model.name)
                                            ? 'bg-primary-600/20 border border-primary-500/30'
                                            : 'bg-dark-800/40 border border-transparent hover:bg-dark-800/80'
                                        }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedModels.includes(model.name)}
                                        onChange={() => toggleModel(model.name)}
                                        className="w-4 h-4 rounded accent-primary-500"
                                    />
                                    <span className="text-sm font-medium text-white flex-1">{model.name}</span>
                                    <StatusBadge status={model.type} />
                                </label>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Run Button */}
            <div className="flex justify-center">
                <button
                    className="btn-primary px-12 py-4 text-lg flex items-center gap-3"
                    onClick={handleRunBenchmark}
                    disabled={loading || !selectedDataset || selectedModels.length === 0}
                >
                    {loading ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Running Benchmark...
                        </>
                    ) : (
                        <>
                            <HiOutlinePlay className="w-5 h-5" />
                            Run Benchmark
                        </>
                    )}
                </button>
            </div>

            {loading && (
                <div className="card text-center py-12">
                    <div className="w-16 h-16 border-4 border-dark-600 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-lg font-semibold text-white">Running benchmark tests...</p>
                    <p className="text-dark-400 mt-2">This may take several minutes depending on model count and dataset size.</p>
                </div>
            )}

            {/* Results */}
            {results && (
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <HiOutlineChartBar className="w-6 h-6 text-primary-400" />
                        <h2 className="text-xl font-bold text-white">
                            Benchmark Results — {results.dataset}
                        </h2>
                        <span className="badge-blue">{results.total_tests} tests</span>
                    </div>

                    {/* Model Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Object.entries(modelAggregates).sort((a, b) => b[1].final - a[1].final).map(([name, agg]) => (
                            <div key={name} className="card-hover">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-bold text-white">{name}</h3>
                                    <span className={`score-pill text-lg ${agg.final >= 0.7 ? 'bg-emerald-500/10 text-emerald-400' : agg.final >= 0.4 ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
                                        {Math.round(agg.final * 100)}%
                                    </span>
                                </div>
                                <div className="space-y-3">
                                    <ScoreBar score={agg.accuracy} label="Accuracy" color="green" />
                                    <ScoreBar score={agg.similarity} label="Similarity" color="blue" />
                                    <ScoreBar score={1 - agg.hallucination} label="Factuality" color="purple" />
                                    <ScoreBar score={agg.completeness} label="Completeness" color="yellow" />
                                    <ScoreBar score={agg.relevance} label="Relevance" color="primary" />
                                </div>
                                <div className="mt-4 pt-3 border-t border-dark-700/50 flex justify-between text-sm text-dark-400">
                                    <span>{agg.total} prompts</span>
                                    <span>Avg {agg.time}ms</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Individual Results */}
                    <div className="card">
                        <h3 className="text-lg font-semibold text-white mb-4">Detailed Results</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-dark-700">
                                        <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Question</th>
                                        <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Model</th>
                                        <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Score</th>
                                        <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Hallucination</th>
                                        <th className="text-right py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.results.flatMap((item, qi) =>
                                        item.models.map((m, mi) => (
                                            <tr key={`${qi}-${mi}`} className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors">
                                                <td className="py-3 px-4 text-dark-300 text-sm max-w-xs truncate">
                                                    {mi === 0 ? item.question : ''}
                                                </td>
                                                <td className="py-3 px-4 font-medium text-white text-sm">{m.model}</td>
                                                <td className="py-3 px-4 text-center">
                                                    {m.success ? (
                                                        <span className={`score-pill ${m.scores.final_score >= 0.7 ? 'bg-emerald-500/10 text-emerald-400' : m.scores.final_score >= 0.4 ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
                                                            {Math.round(m.scores.final_score * 100)}%
                                                        </span>
                                                    ) : <span className="text-red-400 text-sm">Failed</span>}
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    {m.success ? (
                                                        <span className={`score-pill ${m.scores.hallucination_risk <= 0.3 ? 'bg-emerald-500/10 text-emerald-400' : m.scores.hallucination_risk <= 0.6 ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
                                                            {Math.round(m.scores.hallucination_risk * 100)}%
                                                        </span>
                                                    ) : '—'}
                                                </td>
                                                <td className="py-3 px-4 text-right text-dark-400 text-sm">
                                                    {m.success ? `${m.response_time_ms}ms` : '—'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
