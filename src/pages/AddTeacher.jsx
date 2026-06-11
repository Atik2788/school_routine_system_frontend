import React, { useState, useEffect } from 'react';
import { 
  UserPlus, Phone, BookOpen, Save, Loader2, 
  User, Clock, Calendar, Banknote, ShieldCheck 
} from 'lucide-react';
import axios from 'axios';

const AddTeacher = () => {
  const [loading, setLoading] = useState(false);
  const [fetchingSettings, setFetchingSettings] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // ডাইনামিক শিফট টাইমিং স্টোর করার জন্য
  const [globalShifts, setGlobalShifts] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    subject: '',
    teacherType: 'Per-Class', 
    perClassRate: '',
    offDays: [],
    shifts: [] // এখানে '1st Shift', '2nd Shift', '3rd Shift' জমা হবে
  });

  const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  // পেজ লোড হওয়ার সময় গ্লোবাল শিফট সেটিংস (1st, 2nd, 3rd) নিয়ে আসা
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/settings/shift_timing');
        if (res.data.success && res.data.settings) {
          setGlobalShifts(res.data.settings.shiftTiming);
        }
      } catch (err) {
        console.error("Settings fetch error:", err);
      } finally {
        setFetchingSettings(false);
      }
    };
    fetchConfig();
  }, []);

  const handleToggle = (list, item, field) => {
    const newList = list.includes(item) 
      ? list.filter(i => i !== item) 
      : [...list, item];
    setFormData({ ...formData, [field]: newList });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.shifts.length === 0) {
      setMessage({ type: 'error', text: 'Please select at least one shift!' });
      return;
    }
    
    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        whatsappNumber: formData.phone,
        subject: formData.subject,
        teacherType: formData.teacherType,
        perClassRate: formData.teacherType === 'Per-Class' ? Number(formData.perClassRate) : 0,
        offDays: formData.offDays,
        shifts: formData.shifts
      };

      const response = await axios.post('http://localhost:5000/api/teachers', payload);
      if (response.data.success) {
        setMessage({ type: 'success', text: 'Teacher Registered Successfully!' });
        // ফর্ম ক্লিয়ার করা
        setFormData({ name: '', phone: '', subject: '', teacherType: 'Per-Class', perClassRate: '', offDays: [], shifts: [] });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Something went wrong' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4">
      <div className="bg-[#1e293b] p-8 rounded-3xl border border-slate-700 shadow-2xl text-white">
        <div className="flex justify-between items-center mb-8 border-b border-slate-700 pb-6">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <UserPlus className="text-indigo-500" /> Register Teacher
            </h2>
            <p className="text-slate-400 text-sm mt-1">Assign shift, subject and off-days</p>
          </div>
        </div>

        {message.text && (
          <div className={`mb-6 p-4 rounded-xl border flex items-center gap-3 ${
            message.type === 'success' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/50' : 'bg-red-500/10 text-red-500 border-red-500/50'
          }`}>
            <ShieldCheck size={20} /> {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Identity Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-400">Name</label>
              <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-[#0f172a] border border-slate-700 p-3 rounded-xl focus:border-indigo-500 outline-none" placeholder="Full Name" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-400">WhatsApp Number</label>
              <input required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full bg-[#0f172a] border border-slate-700 p-3 rounded-xl focus:border-indigo-500 outline-none" placeholder="017xxxxxxxx" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-400">Main Subject</label>
              <input required value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="w-full bg-[#0f172a] border border-slate-700 p-3 rounded-xl focus:border-indigo-500 outline-none" placeholder="e.g., Mathematics" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-slate-700 pt-8">

            {/* Shift Selection: 1st, 2nd, 3rd */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 font-bold text-indigo-400">
              <Clock size={18}/> Assign Shifts
            </h3>
            
            {fetchingSettings ? (
              <div className="text-slate-500 animate-pulse text-sm italic">Loading shift configurations...</div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {['firstShift', 'secondShift', 'thirdShift'].map((sKey) => {
                  const displayName = sKey === 'firstShift' ? '1st Shift' : sKey === 'secondShift' ? '2nd Shift' : '3rd Shift';
                  const isSelected = formData.shifts.includes(displayName);
                  const shiftInfo = globalShifts?.[sKey];

                  return (
                    <label key={sKey} className={`relative flex flex-col p-4 rounded-2xl border transition-all duration-300 cursor-pointer ${
                      isSelected 
                      ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500' 
                      : 'border-slate-700 bg-[#0f172a] hover:border-slate-500'
                    }`}>
                      <input 
                        type="checkbox" 
                        className="hidden" 
                        checked={isSelected} 
                        onChange={() => handleToggle(formData.shifts, displayName, 'shifts')} 
                      />
                      
                      {/* Header: Shift Name & Indicator */}
                      <div className="flex justify-between items-center mb-3">
                        <span className={`font-bold text-sm ${isSelected ? 'text-white' : 'text-slate-400'}`}>
                          {displayName}
                        </span>
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-slate-600'
                        }`}>
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                        </div>
                      </div>

                      {/* Time Details: 2nd time format (Start - End) */}
                      <div className="grid grid-cols-2 gap-3 mt-1">
                        {/* Period 1 */}
                        <div className={`p-2 rounded-lg border ${isSelected ? 'bg-indigo-500/20 border-indigo-500/30' : 'bg-slate-800/50 border-slate-700'}`}>
                          <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Period 01</p>
                          <p className="text-xs font-mono text-indigo-300">
                            {shiftInfo?.period1?.start || '--:--'} - {shiftInfo?.period1?.end || '--:--'}
                          </p>
                        </div>

                        {/* Period 2 */}
                        <div className={`p-2 rounded-lg border ${isSelected ? 'bg-indigo-500/20 border-indigo-500/30' : 'bg-slate-800/50 border-slate-700'}`}>
                          <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Period 02</p>
                          <p className="text-xs font-mono text-indigo-300">
                            {shiftInfo?.period2?.start || '--:--'} - {shiftInfo?.period2?.end || '--:--'}
                          </p>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

            {/* Payment & Rate */}
            <div className="space-y-4">
              <h3 className="flex items-center gap-2 font-bold text-emerald-400"><Banknote size={18}/> Payment Policy</h3>
              <div className="bg-[#0f172a] p-6 rounded-2xl border border-slate-700 space-y-4">
                <select value={formData.teacherType} onChange={e => setFormData({...formData, teacherType: e.target.value})} className="w-full bg-slate-800 p-3 rounded-xl border border-slate-600 outline-none">
                  <option value="Per-Class">Per-Class Basis</option>
                  <option value="Permanent">Permanent Monthly Salary</option>
                </select>
                {formData.teacherType === 'Per-Class' && (
                  <div className="animate-in fade-in slide-in-from-top-2">
                    <label className="text-xs text-slate-500 mb-1 block">Rate per single class (BDT)</label>
                    <input type="number" placeholder="Enter amount" value={formData.perClassRate} onChange={e => setFormData({...formData, perClassRate: e.target.value})} className="w-full bg-slate-900 border border-slate-700 p-3 rounded-xl" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Off Days Section */}
          <div className="space-y-4 border-t border-slate-700 pt-8">
            <h3 className="flex items-center gap-2 font-bold text-orange-400"><Calendar size={18}/> Weekly Off Days</h3>
            <div className="flex flex-wrap gap-2">
              {days.map(day => (
                <button key={day} type="button" onClick={() => handleToggle(formData.offDays, day, 'offDays')} className={`px-5 py-2 rounded-full border text-xs font-medium transition-all ${
                  formData.offDays.includes(day) ? 'bg-orange-500 border-orange-500 text-white shadow-lg' : 'border-slate-700 text-slate-400 hover:border-slate-500'
                }`}>
                  {day}
                </button>
              ))}
            </div>
          </div>

          <button disabled={loading || fetchingSettings} className="w-full bg-indigo-600 hover:bg-indigo-500 py-4 rounded-2xl font-bold text-lg shadow-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" /> : <Save />} Complete Teacher Registration
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddTeacher;