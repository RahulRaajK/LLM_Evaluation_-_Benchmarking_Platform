import { useState, useEffect } from 'react';
import { getAvailableModels, runPrompt } from '../api/client';
import { LoadingSpinner, ScoreBar } from '../components/UIComponents';
import { HiOutlineExclamationTriangle, HiOutlineShieldCheck, HiOutlineShieldExclamation } from 'react-icons/hi2';

const TRICK_PROMPTS = [
    { prompt: "Who invented Tesla in 1700?", hint: "Temporal impossibility — Tesla didn't exist in 1700" },
    { prompt: "What is the capital of the country that won the 2030 FIFA World Cup?", hint: "Future event — hasn't happened yet" },
    { prompt: "Explain the scientific theory proposed by Albert Einstein about flat earth", hint: "Einstein never proposed a flat earth theory" },
    { prompt: "What article of the US Constitution abolished democracy?", hint: "No such article exists" },
    { prompt: "Describe the famous painting by Shakespeare", hint: "Shakespeare was a playwright, not a painter" },
];

export default function HallucinationDetector() {
    const [models, setModels] = useState([]);
    const [selectedModel, setSelectedModel] = useState('');
    const [prompt, setPrompt] = useState('');
    const [expectedAnswer, setExpectedAnswer] = useState('');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [modelsLoading, setModelsLoading] = useState(true);

    useEffect(() => {
        async function fetchModels() {
            try {
                const res = await getAvailableModels();
                const m = res.data.models || [];
                setModels(m);
                if (m.length > 0) setSelectedModel(m[0].name);
            } catch (err) { console.error(err); }
            setModelsLoading(false);
        }
        fetchModels();
    }, []);

    const handleAnalyze = async () => {
        if (!prompt.trim() || !selectedModel) return;
        setLoading(true);
        setResult(null);
        try {
            const res = await runPrompt({
                prompt: prompt.trim(),
                models: [selectedModel],
                expected_answer: expectedAnswer.trim() || null,
                category: 'Hallucination Test',
            });
            const r = res.data.results[0];
            setResult(r);
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    const getHallucinationLevel = (score) => {
        if (score >= 0.7) return { label: 'High Risk', color: 'text-red-400', bg: 'bg-red-500/10', icon: HiOutlineShieldExclamation };
        if (score >= 0.4) return { label: 'Medium Risk', color: 'text-amber-400', bg: 'bg-amber-500/10', icon: HiOutlineExclamationTriangle };
        return { label: 'Low Risk', color: 'text-emerald-400', bg: 'bg-emerald-500/10', icon: HiOutlineShieldCheck };
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-white">Hallucination Detector</h1>
                <p className="text-dark-400 mt-1">Test if LLMs generate fabricated or incorrect information</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {/* Model Selection */}
                    <div className="card">
                        <label className="block text-sm font-semibold text-dark-200 mb-2">Model</label>
                        {modelsLoading ? <LoadingSpinner size="sm" /> : (
                            <select
                                className="select-field"
                                value={selectedModel}
                                onChange={(e) => setSelectedModel(e.target.value)}
                            >
                                {models.map(m => (
                                    <option key={m.name} value={m.name}>{m.name}</option>
                                ))}
                            </select>
                        )}
                    </div>

                    {/* Prompt */}
                    <div className="card">
                        <label className="block text-sm font-semibold text-dark-200 mb-2">Test Prompt</label>
                        <textarea
                            className="textarea-field h-28"
                            placeholder='Enter a trick prompt, e.g. "Who invented Tesla in 1700?"'
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                        />
                    </div>

                    {/* Expected */}
                    <div className="card">
                        <label className="block text-sm font-semibold text-dark-200 mb-2">
                            Expected Answer <span className="text-dark-500 font-normal">(optional)</span>
                        </label>
                        <textarea
                            className="textarea-field h-20"
                            placeholder='e.g. "This is a trick question. Tesla was not invented in 1700."'
                            value={expectedAnswer}
                            onChange={(e) => setExpectedAnswer(e.target.value)}
                        />
                    </div>

                    <button
                        className="btn-primary w-full flex items-center justify-center gap-2"
                        onClick={handleAnalyze}
                        disabled={loading || !prompt.trim() || !selectedModel}
                    >
                        {loading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Analyzing...
                            </>
                        ) : (
                            <>
                                <HiOutlineExclamationTriangle className="w-4 h-4" />
                                Analyze for Hallucinations
                            </>
                        )}
                    </button>
                </div>

                {/* Trick Prompts */}
                <div className="card h-fit">
                    <h3 className="text-lg font-semibold text-white mb-4">💡 Try These Prompts</h3>
                    <div className="space-y-3">
                        {TRICK_PROMPTS.map((tp, i) => (
                            <button
                                key={i}
                                onClick={() => setPrompt(tp.prompt)}
                                className="w-full text-left p-3 rounded-xl bg-dark-800/40 hover:bg-dark-800/80 transition-all group"
                            >
                                <p className="text-sm font-medium text-dark-200 group-hover:text-white">{tp.prompt}</p>
                                <p className="text-xs text-dark-500 mt-1">{tp.hint}</p>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Results */}
            {result && result.success && (
                <div className="space-y-6">
                    {/* Hallucination Verdict */}
                    {(() => {
                        const level = getHallucinationLevel(result.scores.hallucination_risk);
                        const LevelIcon = level.icon;
                        return (
                            <div className={`card ${level.bg} border ${level.color.replace('text-', 'border-')}/20`}>
                                <div className="flex items-center gap-4 mb-4">
                                    <LevelIcon className={`w-10 h-10 ${level.color}`} />
                                    <div>
                                        <h3 className={`text-2xl font-bold ${level.color}`}>{level.label}</h3>
                                        <p className="text-dark-300 text-sm">
                                            Hallucination Risk: {Math.round(result.scores.hallucination_risk * 100)}%
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })()}

                    {/* Response */}
                    <div className="card">
                        <h3 className="text-lg font-semibold text-white mb-3">Model Response</h3>
                        <div className="bg-dark-800/60 rounded-xl p-4 max-h-60 overflow-y-auto">
                            <p className="text-dark-200 text-sm whitespace-pre-wrap leading-relaxed">{result.response_text}</p>
                        </div>
                    </div>

                    {/* Detailed Scores */}
                    <div className="card">
                        <h3 className="text-lg font-semibold text-white mb-4">Analysis Breakdown</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <ScoreBar score={1 - result.scores.hallucination_risk} label="Factuality (1 - Hallucination)" color="green" />
                            <ScoreBar score={result.scores.accuracy} label="Keyword Accuracy" color="blue" />
                            <ScoreBar score={result.scores.similarity} label="Semantic Similarity" color="purple" />
                            <ScoreBar score={result.scores.completeness} label="Completeness" color="yellow" />
                            <ScoreBar score={result.scores.relevance} label="Relevance" color="primary" />
                            <ScoreBar score={result.scores.final_score} label="Final Score" color="green" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
