import React, { useState, useEffect } from 'react';
import { BookOpen, PlusCircle, Trash2, AlertCircle, RefreshCw, List } from 'lucide-react';
import axios from 'axios';

const SubjectManagement = () => {
  const [subjects, setSubjects] = useState([]);
  const [newSubject, setNewSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // =========================
  // FETCH ALL SUBJECTS
  // =========================
  const fetchSubjects = async () => {
    setFetchLoading(true);
    try {
      const res = await axios.get('http://localhost:5000/api/subjects');
      if (res.data?.success) {
        setSubjects(res.data.subjects || []);
      }
    } catch (err) {
      console.error('Failed to fetch subjects:', err);
      setMessage({ type: 'error', text: 'Failed to load subjects list.' });
    } finally {
      setFetchLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  // =========================
  // ADD NEW SUBJECT
  // =========================
  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!newSubject.trim()) return;

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await axios.post('http://localhost:5000/api/subjects', {
        name: newSubject.trim()
      });

      if (res.data.success) {
        setMessage({ type: 'success', text: 'Subject added successfully!' });
        setNewSubject('');
        fetchSubjects(); // Reload list
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Something went wrong.'
      });
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // DELETE SUBJECT
  // =========================
  const handleDeleteSubject = async (id) => {
    if (!id) {
      setMessage({ type: 'error', text: 'Invalid Subject ID. Cannot delete.' });
      return;
    }

    if (!window.confirm('Are you sure you want to delete this subject?')) return;

    setMessage({ type: '', text: '' });

    try {
      const res = await axios.delete(`http://localhost:5000/api/subjects/${id}`);
      
      if (res.data?.success) {
        setMessage({ type: 'success', text: 'Subject deleted successfully!' });
        
        // এপিআই কল সফল হলে ডাটাবেজ থেকে আবার রিফ্রেস করার আগেই 
        // লোকাল স্টেট থেকে ইনস্ট্যান্ট রিমুভ করে দেওয়া (Optimistic UI Update)
        setSubjects(prevSubjects => prevSubjects.filter(sub => (sub._id || sub.id) !== id));
      } else {
        setMessage({ type: 'error', text: res.data?.message || 'Failed to delete.' });
      }
    } catch (err) {
      console.error('Delete error details:', err);
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete subject. Check backend route.'
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 min-h-screen bg-[#0b1120] text-white">
      {/* HEADER */}
      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-3xl font-black text-white flex items-center gap-3">
          <div className="p-2 bg-indigo-600/20 rounded-xl">
            <BookOpen className="text-indigo-500" size={28} />
          </div>
          Subject Management
        </h2>
        <button 
          type="button"
          onClick={fetchSubjects}
          className="p-2 bg-[#161f30] border border-slate-800 rounded-xl hover:bg-slate-800 transition-all text-slate-400 hover:text-white"
          title="Refresh List"
        >
          <RefreshCw size={16} className={fetchLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* ALERT MESSAGES */}
      {message.text && (
        <div
          className={`p-4 rounded-2xl mb-6 flex items-center gap-3 text-sm font-bold border ${
            message.type === 'error'
              ? 'bg-red-500/10 border-red-500/20 text-red-400'
              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
          }`}
        >
          <AlertCircle size={18} />
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* LEFT COLUMN: ADD SUBJECT FORM */}
        <div className="bg-[#161f30] p-6 rounded-[2rem] border border-slate-800 h-fit">
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
            <PlusCircle size={16} className="text-indigo-500" />
            Add New Subject
          </h3>

          <form onSubmit={handleAddSubject} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                Subject Name
              </label>
              <input
                type="text"
                placeholder="e.g. Physics, Higher Math"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="w-full bg-[#0b1120] border border-slate-800 text-white px-4 py-2.5 rounded-xl outline-none text-sm focus:border-indigo-500 transition-all"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black py-2.5 rounded-xl text-sm transition-all shadow-lg"
            >
              {loading ? (
                <RefreshCw className="animate-spin" size={16} />
              ) : (
                <PlusCircle size={16} />
              )}
              SAVE SUBJECT
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: SUBJECTS LIST */}
        <div className="md:grid-cols-1 md:col-span-2 bg-[#161f30] p-6 rounded-[2rem] border border-slate-800">
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
            <List size={16} className="text-indigo-500" />
            Registered Subjects ({subjects.length})
          </h3>

          {fetchLoading && subjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <RefreshCw className="animate-spin mb-2" size={24} />
              <span className="text-sm">Loading subjects...</span>
            </div>
          ) : subjects.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm font-medium">
              No subjects registered yet. Use the form to add one!
            </div>
          ) : (
            <div className="overflow-hidden border border-slate-900 rounded-xl bg-[#0b1120]/50">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0b1120] border-b border-slate-900 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3 w-16">#</th>
                    <th className="px-4 py-3">Subject Name</th>
                    <th className="px-4 py-3 text-right w-24">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-950 text-sm">
                  {subjects.map((sub, index) => {
                    const subId = sub._id || sub.id;
                    return (
                      <tr key={subId || index} className="hover:bg-slate-900/40 transition-colors">
                        <td className="px-4 py-3 text-xs font-mono text-slate-500">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-200">
                          {sub.name}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteSubject(subId)}
                            className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                            title="Delete Subject"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubjectManagement;