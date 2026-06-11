import React, { useState, useEffect } from 'react';
import { ArrowLeft, RefreshCw, Search, User, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const DeletedTeachers = () => {
  const [deletedTeachers, setDeletedTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    fetchArchiveTeachers();
  }, []);

  const fetchArchiveTeachers = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/teachers/archive');
      if (res.data && res.data.success && Array.isArray(res.data.teachers)) {
        setDeletedTeachers(res.data.teachers);
      } else {
        setDeletedTeachers(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      console.error("Error fetching archived teachers:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (id) => {
    if (window.confirm("Are you sure you want to restore and reassign this teacher?")) {
      try {
        const res = await axios.put(`http://localhost:5000/api/teachers/restore/${id}`);
        if (res.data.success) {
          // আর্কাইভ লিস্ট থেকে সাথে সাথে সরিয়ে ফেলা
          setDeletedTeachers(prev => prev.filter(t => t._id !== id));
          alert("Teacher restored and reassigned successfully!");
        }
      } catch (err) {
        console.error("Restore failed:", err);
        alert("Failed to restore teacher.");
      }
    }
  };

  const filteredTeachers = deletedTeachers.filter(t => 
    t.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f172a]">
      <div className="text-orange-500 font-bold animate-pulse uppercase tracking-widest text-xs">Loading Archive...</div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto p-6 min-h-screen">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
        <div>
          <button 
            onClick={() => navigate('/teachers')} // মেইন টিচার লিস্টে ফেরত যাওয়া
            className="flex items-center gap-2 text-slate-400 hover:text-white mb-3 text-xs uppercase font-bold tracking-wider transition-colors"
          >
            <ArrowLeft size={14} /> Back to Faculty List
          </button>
          <h2 className="text-3xl font-black text-white flex items-center gap-3">
            Archived Teachers
          </h2>
          <p className="text-slate-500 text-xs mt-1 font-medium uppercase tracking-widest">Reassign or manage deactivated staff</p>
        </div>
        
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text"
            placeholder="Search archived teachers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#1e293b] border border-slate-700 text-white pl-12 pr-4 py-3 rounded-2xl outline-none focus:border-orange-500 transition-all shadow-lg"
          />
        </div>
      </div>

      {/* Archive Table */}
      <div className="bg-[#1e293b]/50 backdrop-blur-xl rounded-[2.5rem] border border-slate-700 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/40 text-slate-400 text-[10px] uppercase font-black tracking-widest">
                <th className="px-8 py-6">Identity</th>
                <th className="px-8 py-6">Contact</th>
                <th className="px-8 py-6 text-center">Status</th>
                <th className="px-8 py-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="text-white divide-y divide-slate-800/50">
              {filteredTeachers.map((teacher) => (
                <tr key={teacher._id} className="hover:bg-orange-500/5 transition-all group">
                  
                  {/* Avatar & Name */}
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-900 rounded-xl overflow-hidden border border-slate-700 flex items-center justify-center shrink-0">
                        {teacher.image ? (
                          <img src={teacher.image} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <User size={18} className="text-slate-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-300 group-hover:text-orange-400 transition-colors">{teacher.name}</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase italic">{teacher.subject || "Instructor"}</p>
                      </div>
                    </div>
                  </td>
                  
                  {/* Phone */}
                  <td className="px-8 py-5">
                    <span className="font-mono text-sm text-slate-400">{teacher.phone}</span>
                  </td>

                  {/* Status */}
                  <td className="px-8 py-5 text-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase bg-slate-800 border border-slate-700 px-3 py-1 rounded-lg">
                      {teacher.status || 'Archived'}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-8 py-5 text-right">
                    <button 
                      onClick={() => handleRestore(teacher._id)} 
                      className="px-4 py-2 bg-slate-800 border border-slate-700 text-xs font-bold text-emerald-500 hover:bg-emerald-600 hover:text-white hover:border-emerald-500 rounded-xl transition-all shadow-md flex items-center gap-1.5 ml-auto active:scale-95"
                      title="Reassign Teacher"
                    >
                      <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
                      Assign Again
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty State */}
        {filteredTeachers.length === 0 && (
          <div className="p-20 text-center text-slate-500">
            <CheckCircle size={40} className="mx-auto mb-4 opacity-20 text-emerald-500" />
            <p className="font-black tracking-widest uppercase text-xs text-slate-400">Archive is Empty</p>
            <p className="text-[11px] text-slate-600 mt-1 normal-case font-medium">All registered teachers are currently active.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeletedTeachers;