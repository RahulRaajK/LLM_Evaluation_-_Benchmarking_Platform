import { useState, useEffect } from 'react';
import { getAvailableModels, runPrompt } from '../api/client';
import { ScoreBar, LoadingSpinner, StatusBadge } from '../components/UIComponents';
import { HiOutlinePaperAirplane, HiOutlineSparkles } from 'react-icons/hi2';

export default function PromptTester() {
    const [models, setModels] = useState([]);
    const [selectedModels, setSelectedModels] = useState([]);
    const [prompt, setPrompt] = useState('');
    const [expectedAnswer, setExpectedAnswer] = useState('');
    const [category, setCategory] = useState('');
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [modelsLoading, setModelsLoading] = useState(true);

    useEffect(() => {
        async function fetchModels() {
            try {
                const res = await getAvailableModels();
                setModels(res.data.models || []);
            } catch (err) {
                console.error('Failed to fetch models:', err);
            }
            setModelsLoading(false);
        }
        fetchModels();
    }, []);

    const toggleModel = (modelName) => {
        setSelectedModels(prev =>
            prev.includes(modelName)
                ? prev.filter(m => m !== modelName)
                : [...prev, modelName]
        );
    };

    const handleRun = async () => {
        if (!prompt.trim() || selectedModels.length === 0) return;
        setLoading(true);
        setResults(null);
        try {
            const res = await runPrompt({
                prompt: prompt.trim(),
                models: selectedModels,
                expected_answer: expectedAnswer.trim() || null,
                category: category.trim() || null,
            });
            setResults(res.data);
        } catch (err) {
            console.error('Failed to run prompt:', err);
        }
        setLoading(false);
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-white">Prompt Tester</h1>
                <p className="text-dark-400 mt-1">Test prompts against LLM models and evaluate responses</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Input Panel */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Prompt */}
                    <div className="card">
                        <label className="block text-sm font-semibold text-dark-200 mb-2">Prompt</label>
                        <textarea
                            className="textarea-field h-32"
                            placeholder='Enter your prompt, e.g. "What is Article 21 of the Indian Constitution?"'
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                        />
                    </div>

                    {/* Expected Answer */}
                    <div className="card">
                        <label className="block text-sm font-semibold text-dark-200 mb-2">
                            Expected Answer <span className="text-dark-500 font-normal">(optional — enables accuracy scoring)</span>
                        </label>
                        <textarea
                            className="textarea-field h-24"
                            placeholder="Provide the expected answer for evaluation..."
                            value={expectedAnswer}
                            onChange={(e) => setExpectedAnswer(e.target.value)}
                        />
                    </div>

                    {/* Category */}
                    <div className="card">
                        <label className="block text-sm font-semibold text-dark-200 mb-2">
                            Category <span className="text-dark-500 font-normal">(optional)</span>
                        </label>
                        <input
                            className="input-field"
                            placeholder="e.g. Constitutional Law, Science, History"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        />
                    </div>
                </div>

                {/* Model Selection */}
                <div className="card h-fit">
                    <h3 className="text-lg font-semibold text-white mb-4">Select Models</h3>
                    {modelsLoading ? (
                        <LoadingSpinner size="sm" text="Loading models..." />
                    ) : models.length === 0 ? (
                        <p className="text-dark-400 text-sm text-center py-4">No models found. Is Ollama running?</p>
                    ) : (
                        <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                            {models.map((model) => (
                                <label
                                    key={model.name}
                                    className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-200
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
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-white truncate">{model.name}</p>
                                        <p className="text-xs text-dark-400">{model.parameter_size || model.family}</p>
                                    </div>
                                    <StatusBadge status={model.type} />
                                </label>
                            ))}
                        </div>
                    )}

                    <button
                        className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
                        onClick={handleRun}
                        disabled={loading || !prompt.trim() || selectedModels.length === 0}
                    >
                        {loading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Running...
                            </>
                        ) : (
                            <>
                                <HiOutlinePaperAirplane className="w-4 h-4" />
                                Run Prompt
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Results */}
            {results && (
                <div className="space-y-6">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <HiOutlineSparkles className="w-5 h-5 text-primary-400" />
                        Results
                    </h2>
                    {results.results.map((result, idx) => (
                        <div key={idx} className={`card-hover ${!result.success ? 'border-red-500/30' : ''}`}>
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <h3 className="text-lg font-bold text-white">{result.model}</h3>
                                    {result.success && (
                                        <span className={`score-pill ${result.scores.final_score >= 0.7 ? 'bg-emerald-500/10 text-emerald-400' : result.scores.final_score >= 0.4 ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
                                            {Math.round(result.scores.final_score * 100)}% Overall
                                        </span>
                                    )}
                                </div>
                                {result.success && (
                                    <div className="text-sm text-dark-400">
                                        {result.response_time_ms}ms · {result.token_count} tokens
                                    </div>
                                )}
                            </div>

                            {result.success ? (
                                <>
                                    {/* Response */}
                                    <div className="bg-dark-800/60 rounded-xl p-4 mb-4 max-h-60 overflow-y-auto">
                                        <p className="text-dark-200 text-sm whitespace-pre-wrap leading-relaxed">{result.response_text}</p>
                                    </div>

                                    {/* Scores */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                                        <ScoreBar score={result.scores.accuracy} label="Accuracy" color="green" />
                                        <ScoreBar score={result.scores.similarity} label="Similarity" color="blue" />
                                        <ScoreBar score={1 - result.scores.hallucination_risk} label="Factuality" color="purple" />
                                        <ScoreBar score={result.scores.completeness} label="Completeness" color="yellow" />
                                        <ScoreBar score={result.scores.relevance} label="Relevance" color="primary" />
                                    </div>
                                </>
                            ) : (
                                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                                    <p className="text-red-400 text-sm">❌ {result.error}</p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
