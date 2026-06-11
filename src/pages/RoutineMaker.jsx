import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  BookOpen,
  PlusCircle,
  Edit3,
  X,
  Save,
  AlertCircle
} from 'lucide-react';
import axios from 'axios';

const RoutineMaker = () => {

  // =========================================================
  // FILTER STATES
  // =========================================================

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  );

  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );

  const [targetClass, setTargetClass] = useState('');
  const [targetShift, setTargetShift] = useState('');
  const [targetBatch, setTargetBatch] = useState('');

  // =========================================================
  // DATA STATES
  // =========================================================

  const [monthlyData, setMonthlyData] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState(''); 
  const [modalError, setModalError] = useState('');  

  // =========================================================
  // MODAL STATE
  // =========================================================

  const [isModalOpen, setIsModalOpen] = useState(false);

  // 🆕 extraPeriodType স্টেট: 'class' অথবা 'exam'
  const [extraPeriodType, setExtraPeriodType] = useState('class');

  const [modalData, setModalData] = useState({
    dateString: '',
    dateDisplay: '',
    dayName: '',

    firstClass: '',
    firstTeacher: '',

    secondClass: '',
    secondTeacher: '',

    extraPeriod: '',
    extraTeacher: '',
    extraTime: '04:30 PM'
  });

  // =========================================================
  // LOAD TEACHERS
  // =========================================================

  const fetchAllTeachers = async () => {
    try {
      setGlobalError('');
      const res = await axios.get('http://localhost:5000/api/teachers');

      let extractedTeachers = [];
      if (res.data?.teachers) {
        extractedTeachers = res.data.teachers;
      } else if (Array.isArray(res.data)) {
        extractedTeachers = res.data;
      } else if (Array.isArray(res.data?.data)) {
        extractedTeachers = res.data.data;
      }

      setTeachers(extractedTeachers);
    } catch (err) {
      console.error("Trying fallback endpoint...", err);
      try {
        const fallbackRes = await axios.get('http://localhost:5000/api/teacher');
        let extractedTeachers = fallbackRes.data?.teachers || fallbackRes.data || [];
        if (Array.isArray(extractedTeachers)) {
          setTeachers(extractedTeachers);
        }
      } catch (fallbackErr) {
        setGlobalError('Teacher API load failed.');
      }
    }
  };

  // =========================================================
  // LOAD SUBJECTS
  // =========================================================

  const fetchAllSubjects = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/subjects');
      
      let extractedSubjects = [];
      if (res.data?.subjects) {
        extractedSubjects = res.data.subjects;
      } else if (Array.isArray(res.data)) {
        extractedSubjects = res.data;
      } else if (Array.isArray(res.data?.data)) {
        extractedSubjects = res.data.data;
      }

      setSubjects(extractedSubjects);
      console.log("Subjects loaded for dropdown:", extractedSubjects);
    } catch (err) {
      console.error("Failed to load subjects, trying singular fallback...", err);
      try {
        const fallbackRes = await axios.get('http://localhost:5000/api/subject');
        let extractedSubjects = fallbackRes.data?.subjects || fallbackRes.data || [];
        if (Array.isArray(extractedSubjects)) {
          setSubjects(extractedSubjects);
        }
      } catch (fallbackErr) {
        console.error("Subject loading failed entirely:", fallbackErr);
      }
    }
  };

  // =========================================================
  // LOAD MONTHLY ROUTINE
  // =========================================================

  const fetchMonthlyFramework = async () => {
    if (!targetClass || !targetShift || !targetBatch) return;

    setLoading(true);
    setGlobalError('');

    try {
      const startDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
      const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
      const endDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      const res = await axios.get(
        `http://localhost:5000/api/routine?startDate=${startDate}&endDate=${endDate}`
      );

      const existingRoutines = res.data?.routines || [];
      const rows = [];

      for (let day = 1; day <= lastDay; day++) {
        const dateObj = new Date(selectedYear, selectedMonth - 1, day);
        const yyyy = dateObj.getFullYear();
        const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
        const dd = String(dateObj.getDate()).padStart(2, '0');
        const dateString = `${yyyy}-${mm}-${dd}`;
        const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });

        const matched = existingRoutines.find(r =>
          r.date?.split('T')[0] === dateString &&
          r.classLevel === targetClass &&
          r.shift === targetShift &&
          r.batch === targetBatch
        );

        const p1 = matched?.periods?.find(p => p.slotNumber === 1);
        const p2 = matched?.periods?.find(p => p.slotNumber === 2);
        const p3 = matched?.periods?.find(p => p.slotNumber === 3);

        rows.push({
          dateString,
          dateDisplay: `${dd} ${dateObj.toLocaleDateString('en-US', { month: 'short' })}`,
          dayName,
          firstClass: p1?.subject || '',
          firstTeacher: p1?.teacher?._id || p1?.teacher || '',
          secondClass: p2?.subject || '',
          secondTeacher: p2?.teacher?._id || p2?.teacher || '',
          extraPeriod: p3?.subject || '',
          extraTeacher: p3?.teacher?._id || p3?.teacher || '',
          extraTime: p3?.startTime || '04:30 PM',
          isSaved: !!matched
        });
      }

      setMonthlyData(rows);
    } catch (err) {
      console.error(err);
      setGlobalError('Routine load failed');
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // INITIAL LIFECYCLE LOADS
  // =========================================================

  useEffect(() => {
    fetchAllTeachers();
    fetchAllSubjects();
  }, []);

  useEffect(() => {
    fetchMonthlyFramework();
  }, [targetClass, targetShift, targetBatch, selectedMonth, selectedYear]);

  // =========================================================
  // OPEN MODAL
  // =========================================================

  const openEditModal = (index) => {
    const row = monthlyData[index];
    setModalError(''); 
    
    // extraPeriod আছে কিনা চেক করে টাইপ সেট করা
    if (row.extraPeriod) {
      // যদি extraPeriod থাকে এবং সেটা কোনো টিচারের সাথে সম্পর্কিত না থাকে (এক্সাম টাইপ)
      // বাস্তবে আপনার বর্তমান ডাটা থেকে টাইপ বোঝার উপায় নেই, ডিফল্ট 'class' রাখছি
      setExtraPeriodType('class');
    } else {
      setExtraPeriodType('class');
    }

    setModalData({
      dateString: row.dateString,
      dateDisplay: row.dateDisplay,
      dayName: row.dayName,
      firstClass: row.firstClass,
      firstTeacher: row.firstTeacher,
      secondClass: row.secondClass,
      secondTeacher: row.secondTeacher,
      extraPeriod: row.extraPeriod,
      extraTeacher: row.extraTeacher,
      extraTime: row.extraTime
    });

    setIsModalOpen(true);
  };

  // =========================================================
  // CHECK TEACHER OFF DAY
  // =========================================================

  const checkTeacherOffDay = (teacherId, currentDate) => {
    const teacher = teachers.find(t => t._id === teacherId);
    if (!teacher) return false;

    const dayName = new Date(currentDate).toLocaleDateString('en-US', { weekday: 'long' });

    if (teacher.offDays?.includes(dayName) || teacher.weeklyOffDay === dayName) return true;
    if (teacher.customLeaves?.includes(currentDate)) return true;

    return false;
  };

  // =========================================================
  // CHECK TEACHER CONFLICT
  // =========================================================

  const checkAvailability = async (teacherId, slotNumber) => {
    if (!teacherId) return true;
    try {
      const res = await axios.post('http://localhost:5000/api/routine/check-availability', {
        teacherId,
        date: modalData.dateString,
        slotNumber,
        shift: targetShift
      });
      return res.data.available;
    } catch (err) {
      console.error(err);
      return true; 
    }
  };

  // =========================================================
  // LIVE VALIDATION ON CHANGE WITH DETAILED CONFLICT MESSAGES
  // =========================================================

  const handleTeacherChange = async (slotNumber, teacherId) => {
    setModalError(''); 
    
    let updatedData = { ...modalData };
    if (slotNumber === 1) updatedData.firstTeacher = teacherId;
    if (slotNumber === 2) updatedData.secondTeacher = teacherId;
    if (slotNumber === 3) updatedData.extraTeacher = teacherId;
    setModalData(updatedData);

    if (!teacherId) return;

    const teacher = teachers.find(t => t._id === teacherId);
    const teacherName = teacher?.name || 'Teacher';
    const dayName = new Date(modalData.dateString).toLocaleDateString('en-US', { weekday: 'long' });
    
    if (checkTeacherOffDay(teacherId, modalData.dateString)) {
      setModalError(`⚠️ ${teacherName} is on Leave / Off-Day today (${dayName})!`);
      return;
    }

    try {
      const res = await axios.post('http://localhost:5000/api/routine/check-availability', {
        teacherId,
        date: modalData.dateString,
        slotNumber,
        shift: targetShift
      });

      if (!res.data.available) {
        const detailMessage = res.data.message || `${teacherName} is already busy in Period ${slotNumber}!`;
        setModalError(`⚠️ ${detailMessage}`);
      }
    } catch (err) {
      if (err.response?.data?.message) {
        setModalError(`⚠️ ${err.response.data.message}`);
      }
    }
  };

  // =========================================================
  // SAVE ROUTINE (UPDATED for Exam type)
  // =========================================================

  const handleModalSubmit = async (e) => {
    e.preventDefault();

    if (modalError) {
      alert("Please fix the schedule conflict before saving!");
      return;
    }

    if (!modalData.firstClass || !modalData.firstTeacher) {
      setModalError('⚠️ 1st Period subject & teacher required');
      return;
    }

    if (!modalData.secondClass || !modalData.secondTeacher) {
      setModalError('⚠️ 2nd Period subject & teacher required');
      return;
    }

    // 🆕 Extra Period validation based on type
    if (extraPeriodType === 'class') {
      if (!modalData.extraPeriod && !modalData.extraTeacher) {
        // উভয় ফাঁকা থাকলে স্কিপ করা যায় (অপশনাল)
        // কিছু করার দরকার নেই
      } else if (modalData.extraPeriod && !modalData.extraTeacher) {
        setModalError('⚠️ Class selected but teacher is required for the 3rd period');
        return;
      } else if (!modalData.extraPeriod && modalData.extraTeacher) {
        setModalError('⚠️ Teacher assigned but no subject/topic selected for the 3rd period');
        return;
      }
    } else if (extraPeriodType === 'exam') {
      // Exam এর জন্য টিচার বাধ্যতামূলক নয়
      if (modalData.extraPeriod && modalData.extraTeacher) {
        // Exam এর জন্য টিচার দিলেও সমস্যা নেই, কিন্তু সেটা optional
        // কোন error দেব না
      }
      // শুধু চেক করবো exam title দেওয়া আছে কিনা (optional)
    }

    setLoading(true);

    try {
      const periods = [
        {
          slotNumber: 1,
          startTime: '03:00 PM',
          endTime: '03:45 PM',
          subject: modalData.firstClass,
          teacher: modalData.firstTeacher
        },
        {
          slotNumber: 2,
          startTime: '03:45 PM',
          endTime: '04:30 PM',
          subject: modalData.secondClass,
          teacher: modalData.secondTeacher
        }
      ];

      // 🆕 extraPeriod যোগ করার সময় Type অনুযায়ী behaviour
      if (modalData.extraPeriod) {
        periods.push({
          slotNumber: 3,
          startTime: modalData.extraTime,
          endTime: '05:15 PM',
          subject: extraPeriodType === 'exam' ? `[EXAM] ${modalData.extraPeriod}` : modalData.extraPeriod,
          teacher: extraPeriodType === 'exam' ? null : (modalData.extraTeacher || null)
        });
      }

      const payload = {
        date: modalData.dateString,
        shift: targetShift,
        classLevel: targetClass,
        batch: targetBatch,
        periods
      };

      const res = await axios.post('http://localhost:5000/api/routine', payload);

      if (res.data?.success) {
        setIsModalOpen(false);
        fetchMonthlyFramework();
      }

    } catch (err) {
      console.error(err);
      setModalError(err.response?.data?.message || 'Failed to save routine');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 min-h-screen bg-[#0b1120] text-white font-sans">
      
      {/* HEADER */}
      <div className="mb-6">
        <h2 className="text-2xl md:text-3xl font-black tracking-tight flex items-center gap-3">
          <Calendar size={28} className="text-indigo-400" /> Routine Maker
        </h2>
      </div>

      {globalError && (
        <div className="mb-4 p-4 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 flex items-center gap-2 text-sm">
          <AlertCircle size={18}/> {globalError}
        </div>
      )}

      {/* FILTER PANEL */}
      <div className="bg-[#161f30] p-5 rounded-2xl border border-slate-800 mb-8 shadow-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
            <select value={targetClass} onChange={(e) => setTargetClass(e.target.value)} className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full">
              <option value="" className="bg-[#161f30]">Select Class</option>
              {['6', '7', '8', '9', '10', '11', '12'].map(c => <option key={c} value={c} className="bg-[#161f30]">Class {c}</option>)}
            </select>
          </div>
          <div className="bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
            <select value={targetShift} onChange={(e) => setTargetShift(e.target.value)} className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full">
              <option value="" className="bg-[#161f30]">Select Shift</option>
              <option value="firstShift" className="bg-[#161f30]">1st Shift</option>
              <option value="secondShift" className="bg-[#161f30]">2nd Shift</option>
              <option value="thirdShift" className="bg-[#161f30]">3rd Shift</option>
            </select>
          </div>
          <div className="bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
            <select value={targetBatch} onChange={(e) => setTargetBatch(e.target.value)} className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full">
              <option value="" className="bg-[#161f30]">Select Batch</option>
              {['Alpha', 'Beta', 'Electron', 'Proton', 'Neutron'].map(b => <option key={b} value={b} className="bg-[#161f30]">{b}</option>)}
            </select>
          </div>
          <div className="bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full">
              {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, idx) => (
                <option key={idx} value={idx + 1} className="bg-[#161f30]">{m}</option>
              ))}
            </select>
          </div>
          <div className="bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
            <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full">
              {[2026, 2027, 2028].map(y => <option key={y} value={y} className="bg-[#161f30]">{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* MATRIX TABLE */}
      {!targetClass || !targetShift || !targetBatch ? (
        <div className="text-center py-16 bg-[#161f30] rounded-[2rem] border border-slate-800 text-slate-500 text-sm font-medium">
          ⚠️ Configuration Panel Locked. Select Class, Shift & Batch to view the tracking framework.
        </div>
      ) : (
        <div className="bg-[#161f30] rounded-[2rem] border border-slate-800 shadow-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0b1120] border-b border-slate-800 text-[11px] font-black uppercase text-slate-400 text-center">
                  <th className="py-4 px-4 border-r border-slate-800 w-24">Date</th>
                  <th className="py-4 px-4 border-r border-slate-800 w-24">Day</th>
                  <th className="py-4 px-4 border-r border-slate-800">1st Period</th>
                  <th className="py-4 px-4 border-r border-slate-800">2nd Period</th>
                  <th className="py-4 px-4 border-r border-slate-800 text-indigo-400 bg-indigo-950/20">Extra Class / Exam</th>
                  <th className="py-4 px-4 w-28">Action</th>
                 </tr>
              </thead>
              <tbody className="text-xs divide-y divide-slate-800 text-center font-medium">
                {monthlyData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#0b1120]/30 transition-colors">
                    <td className="py-3 px-2 border-r border-slate-800 font-mono text-slate-300">{row.dateDisplay}</td>
                    <td className={`py-3 px-2 border-r border-slate-800 font-bold ${row.dayName === 'Friday' ? 'text-red-400' : 'text-slate-400'}`}>{row.dayName}</td>
                    <td className="py-3 px-4 border-r border-slate-800 text-white font-semibold">
                      {row.firstClass ? `${row.firstClass} (${teachers.find(t=>t._id===row.firstTeacher)?.name || 'Assigned'})` : '-'}
                    </td>
                    <td className="py-3 px-4 border-r border-slate-800 text-white font-semibold">
                      {row.secondClass ? `${row.secondClass} (${teachers.find(t=>t._id===row.secondTeacher)?.name || 'Assigned'})` : '-'}
                    </td>
                    <td className="py-3 px-4 border-r border-slate-800 text-indigo-300 bg-indigo-950/5 font-semibold">
                      {row.extraPeriod ? (
                        row.extraPeriod.startsWith('[EXAM]') 
                          ? `📝 ${row.extraPeriod.replace('[EXAM]', '').trim()}`
                          : `${row.extraPeriod} (${teachers.find(t=>t._id===row.extraTeacher)?.name || 'Assigned'})`
                      ) : '-'}
                    </td>
                    <td className="py-2 px-3">
                      <button
                        onClick={() => openEditModal(idx)}
                        className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg font-black text-[11px] transition-all text-white
                          ${row.isSaved ? 'bg-amber-600 hover:bg-amber-500' : 'bg-emerald-600 hover:bg-emerald-500'}`}
                      >
                        {row.isSaved ? <Edit3 size={12}/> : <PlusCircle size={12}/>}
                        {row.isSaved ? 'Edit' : 'Add'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL COMPONENT WITH EXAM OPTION
         ========================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#161f30] border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            
            <div className="bg-[#0b1120] p-4 flex items-center justify-between border-b border-slate-800">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">Setup Schedule Panel</h3>
                <p className="text-[12px] text-indigo-400 font-mono mt-0.5 font-bold">
                  {modalData.dateDisplay} ({modalData.dayName})
                </p>
                
                {modalError && (
                  <div className="mt-2 text-xs font-bold text-red-400 flex items-center gap-1.5 animate-pulse bg-red-500/10 py-1 px-2.5 rounded-lg border border-red-500/20">
                    <AlertCircle size={14}/>
                    <span>{modalError}</span>
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/50 transition-all">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              
              {/* 1st Period */}
              <div className="p-3 bg-[#0b1120]/60 rounded-xl border border-slate-800/80 space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1">
                  <BookOpen size={11} className="text-emerald-400"/> 1st Period (03:00 PM - 03:45 PM)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={modalData.firstClass}
                    onChange={(e) => setModalData({...modalData, firstClass: e.target.value})}
                    className="bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-bold text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="">Select Subject</option>
                    {subjects.map(s => (
                      <option key={s._id} value={s.name} className="bg-[#161f30]">{s.name}</option>
                    ))}
                  </select>

                  <select
                    value={modalData.firstTeacher}
                    onChange={(e) => handleTeacherChange(1, e.target.value)}
                    className="bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-bold text-slate-300 outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="">Assign Teacher</option>
                    {teachers.map(t => (
                      <option key={t._id} value={t._id} className="bg-[#161f30]">{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2nd Period */}
              <div className="p-3 bg-[#0b1120]/60 rounded-xl border border-slate-800/80 space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1">
                  <BookOpen size={11} className="text-emerald-400"/> 2nd Period (03:45 PM - 04:30 PM)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={modalData.secondClass}
                    onChange={(e) => setModalData({...modalData, secondClass: e.target.value})}
                    className="bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-bold text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="">Select Subject</option>
                    {subjects.map(s => (
                      <option key={s._id} value={s.name} className="bg-[#161f30]">{s.name}</option>
                    ))}
                  </select>

                  <select
                    value={modalData.secondTeacher}
                    onChange={(e) => handleTeacherChange(2, e.target.value)}
                    className="bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-bold text-slate-300 outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="">Assign Teacher</option>
                    {teachers.map(t => (
                      <option key={t._id} value={t._id} className="bg-[#161f30]">{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 🆕 Extra Period with Type Selection (Class / Exam) */}
              <div className="p-3 bg-indigo-950/20 rounded-xl border border-indigo-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black uppercase text-indigo-300 tracking-wider flex items-center gap-1">
                    <Clock size={11}/> Extra Slot (3rd Period)
                  </label>
                  
                  {/* Type Toggle Buttons */}
                  <div className="flex gap-1 bg-[#0b1120] p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setExtraPeriodType('class')}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-all ${
                        extraPeriodType === 'class' 
                          ? 'bg-indigo-600 text-white' 
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      📚 Class
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExtraPeriodType('exam');
                        // Exam সিলেক্ট করলে টিচার ক্লিয়ার করে দেওয়া ভালো (optional)
                        setModalData({...modalData, extraTeacher: ''});
                      }}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-all ${
                        extraPeriodType === 'exam' 
                          ? 'bg-emerald-600 text-white' 
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      📝 Exam
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {extraPeriodType === 'class' ? (
                      <>
                        <select
                          value={modalData.extraPeriod}
                          onChange={(e) => setModalData({...modalData, extraPeriod: e.target.value})}
                          className="bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-bold text-white outline-none focus:border-indigo-500 cursor-pointer"
                        >
                          <option value="">Select Subject</option>
                          {subjects.map(s => (
                            <option key={s._id} value={s.name} className="bg-[#161f30]">{s.name}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Time (e.g. 04:30 PM)"
                          value={modalData.extraTime}
                          onChange={(e) => setModalData({...modalData, extraTime: e.target.value})}
                          className="bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-mono font-bold text-amber-400 outline-none focus:border-indigo-500 text-center"
                        />
                      </>
                    ) : (
                      <>
                        <input
                          type="text"
                          placeholder="Exam Title (e.g. Final Exam)"
                          value={modalData.extraPeriod}
                          onChange={(e) => setModalData({...modalData, extraPeriod: e.target.value})}
                          className="col-span-1 bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-bold text-white outline-none focus:border-emerald-500"
                        />
                        <input
                          type="text"
                          placeholder="Time (e.g. 04:30 PM)"
                          value={modalData.extraTime}
                          onChange={(e) => setModalData({...modalData, extraTime: e.target.value})}
                          className="bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-mono font-bold text-amber-400 outline-none focus:border-indigo-500 text-center"
                        />
                      </>
                    )}
                  </div>

                  {/* Teacher Select - only show for Class type, or always show but optional for Exam */}
                  <div>
                    {extraPeriodType === 'class' ? (
                      <select
                        value={modalData.extraTeacher}
                        onChange={(e) => handleTeacherChange(3, e.target.value)}
                        className="w-full bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-bold text-slate-300 outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="">Assign Teacher (Required)</option>
                        {teachers.map(t => (
                          <option key={t._id} value={t._id} className="bg-[#161f30]">{t.name}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="flex items-center gap-2">
                        <select
                          value={modalData.extraTeacher}
                          onChange={(e) => setModalData({...modalData, extraTeacher: e.target.value})}
                          className="flex-1 bg-[#161f30] border border-slate-800 rounded-lg p-2 text-xs font-bold text-slate-300 outline-none focus:border-emerald-500 cursor-pointer"
                        >
                          <option value="">Optional: Assign Teacher (if any)</option>
                          {teachers.map(t => (
                            <option key={t._id} value={t._id} className="bg-[#161f30]">{t.name}</option>
                          ))}
                        </select>
                        <span className="text-[9px] text-emerald-400/70 font-medium bg-emerald-950/30 px-2 py-1 rounded-full whitespace-nowrap">
                          Optional
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {extraPeriodType === 'exam' && (
                    <p className="text-[9px] text-slate-500 italic mt-1">
                      ℹ️ Exam এর জন্য Teacher বাধ্যতামূলক নয়। চাইলে দিতে পারেন অথবা ফাঁকা রাখতে পারেন।
                    </p>
                  )}
                </div>
              </div>

              {/* ACTION FOOTER */}
              <div className="flex gap-3 justify-end pt-2 border-t border-slate-800">
                <button type="button" onClick={() => setIsModalOpen(false)} className="bg-slate-800 hover:bg-slate-700 text-xs font-bold py-2 px-4 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={loading || !!modalError} className="bg-indigo-600 hover:bg-indigo-500 flex items-center gap-1.5 text-xs font-black py-2 px-5 rounded-xl transition-all text-white shadow-lg disabled:opacity-40 disabled:cursor-not-allowed">
                  <Save size={14}/>
                  {loading ? 'Saving...' : 'Save Schedule'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default RoutineMaker;