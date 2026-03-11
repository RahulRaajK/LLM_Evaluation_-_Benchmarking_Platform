import { useState, useEffect } from 'react';
import { getDatasets, getDataset, createDataset, addDatasetItems, deleteDataset, importDataset } from '../api/client';
import { LoadingSpinner, EmptyState } from '../components/UIComponents';
import { HiOutlineFolder, HiOutlinePlus, HiOutlineTrash, HiOutlineArrowUpTray, HiOutlineEye } from 'react-icons/hi2';

export default function Datasets() {
    const [datasets, setDatasets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [showAddItems, setShowAddItems] = useState(null);
    const [viewDataset, setViewDataset] = useState(null);
    const [newName, setNewName] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newQuestion, setNewQuestion] = useState('');
    const [newExpected, setNewExpected] = useState('');
    const [newCategory, setNewCategory] = useState('');
    const [newDifficulty, setNewDifficulty] = useState('medium');

    const fetchDatasets = async () => {
        try {
            const res = await getDatasets();
            setDatasets(res.data.datasets || []);
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    useEffect(() => { fetchDatasets(); }, []);

    const handleCreate = async () => {
        if (!newName.trim()) return;
        try {
            await createDataset({ name: newName.trim(), description: newDesc.trim() });
            setShowCreate(false);
            setNewName('');
            setNewDesc('');
            fetchDatasets();
        } catch (err) { console.error(err); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this dataset?')) return;
        try {
            await deleteDataset(id);
            fetchDatasets();
        } catch (err) { console.error(err); }
    };

    const handleAddItem = async () => {
        if (!newQuestion.trim()) return;
        try {
            await addDatasetItems(showAddItems, {
                items: [{
                    question: newQuestion.trim(),
                    expected_answer: newExpected.trim() || null,
                    category: newCategory.trim() || null,
                    difficulty: newDifficulty,
                }],
            });
            setNewQuestion('');
            setNewExpected('');
            setNewCategory('');
            // Refresh view
            if (viewDataset?.dataset_id === showAddItems) {
                const res = await getDataset(showAddItems);
                setViewDataset(res.data);
            }
            fetchDatasets();
        } catch (err) { console.error(err); }
    };

    const handleImport = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            await importDataset(file);
            fetchDatasets();
        } catch (err) { console.error(err); }
        e.target.value = '';
    };

    const handleView = async (id) => {
        try {
            const res = await getDataset(id);
            setViewDataset(res.data);
        } catch (err) { console.error(err); }
    };

    if (loading) return <LoadingSpinner text="Loading datasets..." />;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Benchmark Datasets</h1>
                    <p className="text-dark-400 mt-1">Manage test datasets for benchmarking</p>
                </div>
                <div className="flex gap-3">
                    <label className="btn-secondary flex items-center gap-2 cursor-pointer">
                        <HiOutlineArrowUpTray className="w-4 h-4" />
                        Import JSON
                        <input type="file" accept=".json" className="hidden" onChange={handleImport} />
                    </label>
                    <button className="btn-primary flex items-center gap-2" onClick={() => setShowCreate(true)}>
                        <HiOutlinePlus className="w-4 h-4" />
                        New Dataset
                    </button>
                </div>
            </div>

            {/* Create Modal */}
            {showCreate && (
                <div className="card glow-border">
                    <h3 className="text-lg font-semibold text-white mb-4">Create New Dataset</h3>
                    <div className="space-y-4">
                        <input className="input-field" placeholder="Dataset name" value={newName} onChange={(e) => setNewName(e.target.value)} />
                        <textarea className="textarea-field h-20" placeholder="Description" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
                        <div className="flex gap-3">
                            <button className="btn-primary" onClick={handleCreate}>Create</button>
                            <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Dataset List */}
            {datasets.length === 0 ? (
                <EmptyState
                    icon={HiOutlineFolder}
                    title="No Datasets Yet"
                    description="Create a new dataset or import a JSON file to get started with benchmarking."
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {datasets.map(ds => (
                        <div key={ds.dataset_id} className="card-hover">
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <h3 className="text-lg font-bold text-white">{ds.name}</h3>
                                    <p className="text-sm text-dark-400 mt-1">{ds.description || 'No description'}</p>
                                </div>
                                <span className="badge-blue">{ds.item_count} items</span>
                            </div>
                            <p className="text-xs text-dark-500 mb-4">Created: {new Date(ds.created_at).toLocaleDateString()}</p>
                            <div className="flex gap-2">
                                <button
                                    className="btn-secondary py-2 px-3 text-sm flex items-center gap-1.5"
                                    onClick={() => handleView(ds.dataset_id)}
                                >
                                    <HiOutlineEye className="w-4 h-4" />
                                    View
                                </button>
                                <button
                                    className="btn-secondary py-2 px-3 text-sm flex items-center gap-1.5"
                                    onClick={() => { setShowAddItems(ds.dataset_id); setViewDataset(null); }}
                                >
                                    <HiOutlinePlus className="w-4 h-4" />
                                    Add
                                </button>
                                <button
                                    className="btn-danger py-2 px-3 text-sm flex items-center gap-1.5"
                                    onClick={() => handleDelete(ds.dataset_id)}
                                >
                                    <HiOutlineTrash className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Items Panel */}
            {showAddItems && (
                <div className="card glow-border">
                    <h3 className="text-lg font-semibold text-white mb-4">Add Item to Dataset</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <textarea className="textarea-field h-24" placeholder="Question" value={newQuestion} onChange={(e) => setNewQuestion(e.target.value)} />
                        <textarea className="textarea-field h-24" placeholder="Expected Answer" value={newExpected} onChange={(e) => setNewExpected(e.target.value)} />
                        <input className="input-field" placeholder="Category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
                        <select className="select-field" value={newDifficulty} onChange={(e) => setNewDifficulty(e.target.value)}>
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                        </select>
                    </div>
                    <div className="flex gap-3 mt-4">
                        <button className="btn-primary" onClick={handleAddItem}>Add Item</button>
                        <button className="btn-secondary" onClick={() => setShowAddItems(null)}>Close</button>
                    </div>
                </div>
            )}

            {/* View Dataset */}
            {viewDataset && (
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-white">{viewDataset.name} — Items</h3>
                        <button className="btn-secondary py-2 px-3 text-sm" onClick={() => setViewDataset(null)}>Close</button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-dark-700">
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">#</th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Question</th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Expected Answer</th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Category</th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-dark-400 uppercase">Difficulty</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(viewDataset.items || []).map((item, i) => (
                                    <tr key={item.item_id} className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors">
                                        <td className="py-3 px-4 text-dark-500 text-sm">{i + 1}</td>
                                        <td className="py-3 px-4 text-dark-200 text-sm">{item.question}</td>
                                        <td className="py-3 px-4 text-dark-300 text-sm max-w-xs truncate">{item.expected_answer || '—'}</td>
                                        <td className="py-3 px-4 text-dark-400 text-sm">{item.category || '—'}</td>
                                        <td className="py-3 px-4 text-center">
                                            <span className={`badge ${item.difficulty === 'easy' ? 'badge-green' : item.difficulty === 'hard' ? 'badge-red' : 'badge-yellow'}`}>
                                                {item.difficulty}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
