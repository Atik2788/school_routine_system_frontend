import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Save, User, Loader2, Edit3, X, Plus, Trash2,
  Phone, BadgeDollarSign, Calendar, CheckCircle, PartyPopper, Camera, BookOpen
} from 'lucide-react';
import axios from 'axios';

const TeacherDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [showToast, setShowToast] = useState(false);
  
  // কাস্টম ছুটির জন্য নতুন স্টেট
  const [selectedLeaveDate, setSelectedLeaveDate] = useState('');
  const [customLeaves, setCustomLeaves] = useState([]);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    perClassRate: 0,
    teacherType: '',
    offDays: [], // ফিক্সড: স্ট্রিং এর বদলে এখন অ্যারে
    status: '',
    subject: '',
    image: ''
  });

  const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  useEffect(() => {
    const fetchTeacherDetails = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/teachers/${id}`);
        if (res.data.success && res.data.teacher) {
          const data = res.data.teacher;
          setFormData({
            name: data.name || '',
            phone: data.phone || '',
            perClassRate: data.perClassRate || 0,
            teacherType: data.teacherType || 'Per-Class',
            offDays: Array.isArray(data.offDays) ? data.offDays : (data.weeklyOffDay ? [data.weeklyOffDay] : []),
            status: data.status || 'Active',
            subject: data.subject || '',
            image: data.image || ''
          });
          setCustomLeaves(data.customLeaves || []);
        }
      } catch (err) {
        console.error("Error loading details:", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchTeacherDetails();
  }, [id]);

  // সপ্তাহে একাধিক অফ-ডে সিলেক্ট/টগল করার লজিক
  const handleDayToggle = (day) => {
    setFormData(prev => {
      const alreadySelected = prev.offDays.includes(day);
      if (alreadySelected) {
        return { ...prev, offDays: prev.offDays.filter(d => d !== day) };
      } else {
        return { ...prev, offDays: [...prev.offDays, day] };
      }
    });
  };

  // প্রোফাইল ও অফ-ডে আপডেট
  const handleUpdate = async () => {
    setUpdating(true);
    try {
      const res = await axios.put(`http://localhost:5000/api/teachers/${id}`, formData);
      if (res.data.success) {
        setIsEditMode(false);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 4000);
      }
    } catch (err) {
      alert("Update failed!");
    } finally {
      setUpdating(false);
    }
  };

  // কাস্টম ছুটি যোগ করা (Selected Date Leave)
  const handleAddLeave = async () => {
    if (!selectedLeaveDate) return alert("Please select a date first!");
    try {
      const res = await axios.put(`http://localhost:5000/api/teachers/${id}/add-leave`, { date: selectedLeaveDate });
      if (res.data.success) {
        setCustomLeaves(res.data.customLeaves);
        setSelectedLeaveDate('');
      }
    } catch (err) {
      console.error(err);
      alert("Failed to add leave date");
    }
  };

  // কাস্টম ছুটি বাতিল/মুছে ফেলা
  const handleRemoveLeave = async (dateToRemove) => {
    if (window.confirm(`Cancel leave for ${dateToRemove}?`)) {
      try {
        const res = await axios.put(`http://localhost:5000/api/teachers/${id}/remove-leave`, { date: dateToRemove });
        if (res.data.success) {
          setCustomLeaves(res.data.customLeaves);
        }
      } catch (err) {
        console.error(err);
        alert("Failed to remove leave date");
      }
    }
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0f172a] text-indigo-500">
      <Loader2 className="animate-spin mb-4" size={48} />
      <p className="font-bold tracking-widest animate-pulse uppercase text-xs">Accessing Profile...</p>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-6 text-white bg-[#0f172a] min-h-screen relative overflow-hidden">
      
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/5 blur-[120px] -z-10"></div>

      {/* Header */}
      <div className="flex justify-between items-center mb-10 relative z-10">
        <button onClick={() => navigate(-1)} className="group flex items-center gap-2 text-slate-500 hover:text-white transition-all">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold text-xs uppercase tracking-widest">Back</span>
        </button>
        
        <button 
          onClick={() => setIsEditMode(!isEditMode)}
          className={`px-8 py-3 rounded-2xl flex items-center gap-2 font-black transition-all shadow-xl ${
            isEditMode ? "bg-slate-800 text-slate-300" : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-500/20"
          }`}
        >
          {isEditMode ? <><X size={18} /> Cancel</> : <><Edit3 size={18} /> Edit Profile</>}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
        
        {/* Left Card: Image & Identity */}
        <div className="bg-[#1e293b]/50 backdrop-blur-xl p-8 rounded-[3rem] border border-slate-800 text-center shadow-2xl h-fit">
          <div className="relative w-32 h-32 mx-auto mb-6 group">
            <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
            
            <div className="relative w-full h-full bg-slate-900 rounded-[2.5rem] overflow-hidden border border-slate-700 shadow-inner flex items-center justify-center">
              {formData.image ? (
                <img src={formData.image} alt="Teacher" className="w-full h-full object-cover" />
              ) : (
                <User size={48} className="text-slate-700" />
              )}
              
              {isEditMode && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera size={24} className="text-white" />
                </div>
              )}
            </div>
          </div>
          
          {isEditMode && (
            <div className="mb-6 text-left">
              <p className="text-[10px] text-indigo-400 font-black mb-2 uppercase tracking-widest ml-2">Image URL</p>
              <input 
                type="text" 
                placeholder="https://example.com/photo.jpg"
                value={formData.image}
                onChange={(e) => setFormData({...formData, image: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 p-3 rounded-xl text-[11px] outline-none focus:border-indigo-500 transition-all text-slate-300"
              />
            </div>
          )}
          
          <h2 className="text-2xl font-black tracking-tight">{formData.name}</h2>
          <span className="mt-2 inline-block px-4 py-1 bg-indigo-500/10 rounded-full border border-indigo-500/20 text-[10px] text-indigo-400 font-black uppercase tracking-widest">
            {formData.teacherType}
          </span>
          
          <div className="mt-8 pt-8 border-t border-slate-800/50 text-left space-y-4">
            <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
              <p className="text-[9px] text-slate-500 uppercase font-black mb-1 tracking-widest">Phone / WhatsApp</p>
              {isEditMode ? (
                <input 
                  type="text" 
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full bg-transparent border-b border-indigo-500/50 py-1 text-sm outline-none font-mono"
                />
              ) : (
                <p className="font-mono text-slate-200 text-sm flex items-center gap-2"><Phone size={12} className="text-emerald-500"/> {formData.phone}</p>
              )}
            </div>

            <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
              <p className="text-[9px] text-slate-500 uppercase font-black mb-1 tracking-widest">Expertise Subject</p>
              {isEditMode ? (
                <input 
                  type="text" 
                  value={formData.subject}
                  onChange={(e) => setFormData({...formData, subject: e.target.value})}
                  className="w-full bg-transparent border-b border-indigo-500/50 py-1 text-sm outline-none font-bold"
                  placeholder="e.g. Mathematics"
                />
              ) : (
                <p className="text-slate-200 text-sm flex items-center gap-2 font-bold"><BookOpen size={12} className="text-indigo-400"/> {formData.subject || 'Not Assigned'}</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Details Form & Custom Leaves */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Main Info Management */}
          <div className="bg-[#1e293b]/50 backdrop-blur-xl p-10 rounded-[3rem] border border-slate-800 shadow-2xl">
            <div className="flex items-center gap-4 mb-12">
              <div className="h-8 w-1.5 bg-indigo-600 rounded-full shadow-[0_0_15px_rgba(79,70,229,0.5)]"></div>
              <h3 className="text-xl font-black tracking-tight uppercase text-slate-300">Information Management</h3>
            </div>

            <div className="space-y-12">
              {/* Name */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                <span className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">Full Name</span>
                <div className="md:col-span-3">
                  {isEditMode ? (
                    <input 
                      type="text" 
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full bg-slate-900/50 border border-slate-700 p-4 rounded-2xl outline-none focus:border-indigo-500 transition-all font-bold"
                    />
                  ) : (
                    <p className="text-lg font-bold text-slate-200">{formData.name}</p>
                  )}
                </div>
              </div>

              {/* Salary Section */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                <span className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">Remuneration</span>
                <div className="md:col-span-3">
                  {isEditMode ? (
                    <div className="flex gap-4 p-2 bg-slate-900/50 rounded-[1.5rem] border border-slate-800">
                      <input 
                        type="number" 
                        value={formData.perClassRate}
                        onChange={(e) => setFormData({...formData, perClassRate: e.target.value})}
                        className="w-full bg-transparent p-3 outline-none font-black text-indigo-400 text-lg"
                      />
                      <select 
                        value={formData.teacherType}
                        onChange={(e) => setFormData({...formData, teacherType: e.target.value})}
                        className="bg-slate-800 px-4 rounded-xl text-xs font-black uppercase text-white"
                      >
                        <option value="Per-Class">Per-Class</option>
                        <option value="Permanent">Permanent</option>
                      </select>
                    </div>
                  ) : (
                    <p className="text-xl font-black text-emerald-400 flex items-center gap-2">
                      <BadgeDollarSign size={24} className="text-emerald-500"/> {formData.perClassRate} BDT
                    </p>
                  )}
                </div>
              </div>

              {/* Multiple Weekly Off Days */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                <span className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">Weekly Break</span>
                <div className="md:col-span-3">
                  {isEditMode ? (
                    <div>
                      <p className="text-[10px] text-slate-400 mb-3 font-medium">Select one or more days as weekly off days:</p>
                      <div className="flex flex-wrap gap-2">
                        {days.map(day => {
                          const isSelected = formData.offDays.includes(day);
                          return (
                            <button 
                              key={day}
                              type="button"
                              onClick={() => handleDayToggle(day)}
                              className={`px-4 py-2 rounded-xl text-[10px] font-black border transition-all ${
                                isSelected 
                                  ? 'bg-orange-500 border-orange-400 text-white shadow-lg shadow-orange-500/20' 
                                  : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'
                              }`}
                            >
                              {day.substring(0,3)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {formData.offDays.length > 0 ? (
                        formData.offDays.map(day => (
                          <div key={day} className="flex items-center gap-2 bg-red-500/5 px-4 py-2 rounded-xl border border-red-500/10 w-fit">
                            <Calendar size={14} className="text-red-500"/>
                            <span className="text-xs font-black text-red-400 uppercase">{day}</span>
                          </div>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500 italic">No weekly off days set</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Save Button */}
              {isEditMode && (
                <div className="pt-10 border-t border-slate-800/50">
                  <button 
                    onClick={handleUpdate}
                    disabled={updating}
                    className="relative group w-full bg-indigo-600 hover:bg-indigo-500 py-5 rounded-[2rem] font-black text-lg flex items-center justify-center gap-3 shadow-2xl shadow-indigo-500/30 active:scale-[0.98] transition-all"
                  >
                    {updating ? <Loader2 className="animate-spin" /> : <Save size={24} />} 
                    SAVE UPDATED PROFILE
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* New Section: Custom Selected Date Leaves (Always visible to manage) */}
          <div className="bg-[#1e293b]/50 backdrop-blur-xl p-10 rounded-[3rem] border border-slate-800 shadow-2xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="h-8 w-1.5 bg-orange-500 rounded-full shadow-[0_0_15px_rgba(249,115,22,0.5)]"></div>
              <h3 className="text-xl font-black tracking-tight uppercase text-slate-300">Custom Leaves (Selected Dates)</h3>
            </div>
            <p className="text-xs text-slate-400 mb-6">Assign specific dates in the month when this teacher will be unavailable due to special leaves.</p>

            {/* Add Leave Date Input Row */}
            <div className="flex flex-col sm:flex-row gap-3 mb-8 bg-slate-900/40 p-4 rounded-2xl border border-slate-800/60">
              <input 
                type="date"
                value={selectedLeaveDate}
                onChange={(e) => setSelectedLeaveDate(e.target.value)}
                className="bg-slate-950 border border-slate-800 p-3 rounded-xl text-sm outline-none text-slate-200 focus:border-orange-500 transition-all font-mono grow"
              />
              <button
                type="button"
                onClick={handleAddLeave}
                className="bg-orange-600 hover:bg-orange-500 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0 shadow-lg shadow-orange-600/10"
              >
                <Plus size={16} /> Add Leave Date
              </button>
            </div>

            {/* List of Custom Leaves */}
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-black tracking-wider mb-3">Active Leave Dates ({customLeaves.length})</p>
              {customLeaves.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {customLeaves.map(date => (
                    <div key={date} className="flex items-center justify-between bg-slate-900 border border-slate-800 p-3 rounded-xl group hover:border-red-500/30 transition-all">
                      <span className="font-mono text-xs text-slate-300 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-orange-400 rounded-full"></span>
                        {new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </span>
                      <button 
                        type="button"
                        onClick={() => handleRemoveLeave(date)}
                        className="text-slate-500 hover:text-red-400 p-1 rounded-lg hover:bg-red-500/10 transition-colors"
                        title="Cancel Leave"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-6 bg-slate-900/20 rounded-xl border border-dashed border-slate-800 text-slate-500 text-xs italic">
                  No specific leave dates assigned for this month.
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Floating Success Toast */}
      {showToast && (
        <div className="fixed bottom-10 right-10 z-[100] animate-in slide-in-from-bottom-10 duration-500">
           <div className="bg-gradient-to-r from-indigo-600 to-emerald-500 p-[1.5px] rounded-[2rem] shadow-2xl">
              <div className="bg-[#0f172a] px-8 py-5 rounded-[calc(2rem-1.5px)] flex items-center gap-5">
                 <PartyPopper size={28} className="text-emerald-400 animate-bounce" />
                 <div>
                    <h4 className="text-white font-black text-sm uppercase">Success!</h4>
                    <p className="text-slate-400 text-xs">Profile synchronized with database.</p>
                 </div>
                 <X size={20} className="ml-4 text-slate-600 cursor-pointer hover:text-white" onClick={() => setShowToast(false)} />
              </div>
           </div>
        </div>
      )}

    </div>
  );
};

export default TeacherDetails;