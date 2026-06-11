import React, { useState, useEffect } from 'react';
import { Eye, Users, Search, MessageCircle, User, Archive, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const TeacherList = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSubject, setSelectedSubject] = useState(""); // সাবজেক্ট ফিল্টারের জন্য স্টেট
  const navigate = useNavigate();

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/teachers');
      if (res.data && res.data.success && Array.isArray(res.data.teachers)) {
        setTeachers(res.data.teachers);
      } else if (Array.isArray(res.data)) {
        setTeachers(res.data);
      } else {
        setTeachers([]);
      }
    } catch (err) {
      console.error("Error fetching teachers:", err);
    } finally {
      setLoading(false);
    }
  };

  const deleteTeacher = async (id) => {
    if (window.confirm("Are you sure you want to move this teacher to Archive?")) {
      try {
        const res = await axios.put(`http://localhost:5000/api/teachers/soft-delete/${id}`);
        if (res.data.success) {
          setTeachers(prev => prev.filter(t => t._id !== id));
        }
      } catch (err) {
        console.error("Failed to archive teacher:", err);
        alert("Failed to archive teacher. Please check backend console.");
      }
    }
  };

  // --- ডাইনামিক ইউনিক সাবজেক্ট লিস্ট তৈরি (subject এবং subjects array দুইটা থেকেই ডাটা নিবে) ---
  const uniqueSubjects = Array.from(
    new Set(
      teachers.reduce((acc, t) => {
        // ১. মেইন সাবজেক্ট যোগ করা হচ্ছে
        if (t.subject && t.subject.trim() !== "") {
          acc.push(t.subject.trim());
        }
        // ২. এডিশনাল সাবজেক্টস অ্যারে থাকলে সেগুলোও যোগ করা হচ্ছে
        if (Array.isArray(t.subjects)) {
          t.subjects.forEach(sub => {
            if (sub && sub.trim() !== "") acc.push(sub.trim());
          });
        }
        return acc;
      }, [])
    )
  ).sort(); // অ্যালফাবেট অর্ডারে সাজানোর জন্য

  // --- সার্চ এবং সাবজেক্ট ফিল্টারিং কোর লজিক ---
  const filteredTeachers = teachers.filter(t => {
    // সার্চ কি-ওয়ার্ড ছোট হাতের অক্ষরে রূপান্তর
    const cleanSearch = searchTerm.toLowerCase().trim();
    
    // নাম অথবা ফোনের সাথে মিলছে কি না পরীক্ষা (ফোন স্ট্রিং বা নম্বর যাই হোক)
    const matchesSearch = 
      !cleanSearch ||
      t.name?.toLowerCase().includes(cleanSearch) || 
      String(t.phone || '').includes(cleanSearch);
    
    // ড্রপডাউন ফিল্টার চেক (মেইন সাবজেক্ট অথবা এডিশনাল সাবজেক্ট অ্যারেতে আছে কি না)
    const matchesSubject = 
      selectedSubject === "" || 
      t.subject?.toLowerCase() === selectedSubject.toLowerCase() ||
      (Array.isArray(t.subjects) && t.subjects.some(sub => sub?.toLowerCase() === selectedSubject.toLowerCase()));

    return matchesSearch && matchesSubject;
  });

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f172a]">
      <div className="text-indigo-500 font-bold animate-pulse uppercase tracking-widest text-xs">Syncing Teachers...</div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto p-6 min-h-screen bg-[#0f172a]">
      
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between mb-10 gap-4">
        <div>
          <h2 className="text-3xl font-black text-white flex items-center gap-3">
            <div className="p-2 bg-indigo-600/20 rounded-xl">
              <Users className="text-indigo-500" size={28} />
            </div>
            Active Teachers
          </h2>
          <p className="text-slate-500 text-xs mt-1 font-medium uppercase tracking-widest">Manage your current faculty</p>
        </div>
        
        {/* Search, Filter & Actions Wrapper */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 w-full xl:w-auto">
          
          {/* Search Box (Name & Phone) */}
          <div className="relative flex-1 md:w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text"
              placeholder="Search by name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#1e293b] border border-slate-700 text-white pl-12 pr-4 py-3 rounded-2xl outline-none focus:border-indigo-500 transition-all shadow-lg text-sm"
            />
          </div>

          {/* Class/Subject Filter Dropdown */}
          <div className="relative flex-1 md:w-56">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full bg-[#1e293b] border border-slate-700 text-white pl-11 pr-8 py-3 rounded-2xl outline-none focus:border-indigo-500 transition-all shadow-lg text-sm appearance-none cursor-pointer"
            >
              <option value="">All Subjects / Classes</option>
              {uniqueSubjects.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 text-xs">▼</div>
          </div>


        </div>
      </div>

      {/* Table Container */}
      <div className="bg-[#1e293b]/50 backdrop-blur-xl rounded-[2.5rem] border border-slate-700 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/40 text-slate-400 text-[10px] uppercase font-black tracking-widest">
                <th className="px-8 py-6">Identity</th>
                <th className="px-8 py-6">WhatsApp</th>
                <th className="px-8 py-6 text-center">Off Days</th>
                <th className="px-8 py-6 text-center">Status</th>
                <th className="px-8 py-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-white divide-y divide-slate-800/50">
              {filteredTeachers.map((teacher) => (
                <tr key={teacher._id} className="hover:bg-indigo-500/5 transition-all group">
                  {/* Avatar & Name */}
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-900 rounded-xl overflow-hidden border border-slate-700 flex items-center justify-center shrink-0 shadow-inner relative">
                        <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        {teacher.image ? (
                          <img src={teacher.image} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                        ) : (
                          <User size={18} className="text-slate-600 group-hover:text-indigo-400 transition-colors" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-200 group-hover:text-indigo-400 transition-colors line-clamp-1">{teacher.name}</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase italic tracking-wider">
                          {teacher.subject}
                          {Array.isArray(teacher.subjects) && teacher.subjects.length > 0 && `, ${teacher.subjects.join(', ')}`}
                        </p>
                      </div>
                    </div>
                  </td>
                  
                  {/* Phone */}
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-slate-300 tracking-tight">{teacher.phone}</span>
                      <a 
                        href={`https://wa.me/${teacher.phone}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all"
                      >
                        <MessageCircle size={14} />
                      </a>
                    </div>
                  </td>

                  {/* Off Days */}
                  <td className="px-8 py-5 text-center">
                    <div className="flex items-center justify-center gap-1.5 flex-wrap max-w-[200px] mx-auto">
                      {Array.isArray(teacher.offDays) && teacher.offDays.length > 0 ? (
                        teacher.offDays.map((day) => (
                          <span key={day} className="text-[9px] font-black text-orange-400 uppercase bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-lg tracking-wide">
                            {day.substring(0, 3)}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-600 italic font-medium">None</span>
                      )}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-8 py-5 text-center">
                    <span className={`text-[10px] font-black uppercase border px-3 py-1 rounded-xl tracking-widest inline-flex items-center gap-1.5 ${
                      teacher.status === 'Active' 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${teacher.status === 'Active' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`}></span>
                      {teacher.status || 'Active'}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => navigate(`/teachers/${teacher._id}`)} 
                        className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 transition-all shadow-md active:scale-95"
                        title="View & Edit Profile"
                      >
                        <Eye size={16} />
                      </button>
                      
                      <button 
                        onClick={() => deleteTeacher(teacher._id)} 
                        className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:bg-orange-600 hover:text-white hover:border-orange-500 transition-all shadow-md active:scale-95"
                        title="Move to Archive"
                      >
                        <Archive size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty State */}
        {filteredTeachers.length === 0 && (
          <div className="p-20 text-center text-slate-500">
            <Users size={40} className="mx-auto mb-4 opacity-20 animate-bounce text-indigo-500" />
            <p className="font-black tracking-widest uppercase text-xs text-slate-400">No Match Found</p>
            <p className="text-[11px] text-slate-600 mt-1 normal-case font-medium">Try adjusting your search keyword or subject filter.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherList;