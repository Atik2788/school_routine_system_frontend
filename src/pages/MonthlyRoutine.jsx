import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, Clock, Users, BookOpen, AlertCircle, RefreshCw, ChevronLeft, ChevronRight, Grid, Filter, Info } from 'lucide-react';
import axios from 'axios';

const MonthlyRoutine = () => {
  // ১. স্টেটসমূহ (ডিফল্ট কারেন্ট মাস ও বছর)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1); // 1 - 12
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // ফিল্টার স্টেট (শুরুতে ফাঁকা থাকবে যাতে খাতার ড্রয়িং ভিউটি দেখায়)
  const [filterClass, setFilterClass] = useState('');
  const [filterShift, setFilterShift] = useState('');
  const [filterBatch, setFilterBatch] = useState('');

  // ডাটা স্টেট
  const [allRoutines, setAllRoutines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ২. ফ্রন্টএন্ড থেকে মাসের প্রথম ও শেষ তারিখ জেনারেট করে ব্যাকেন্ডে পাঠানো (400 Error Fixer)
  const fetchMonthlyData = async (month, year) => {
    setLoading(true);
    setError('');
    try {
      // ব্যাকেন্ডের ৩ নং রিকোয়ারমেন্ট (Date Range) মেলানোর জন্য মাসের শুরু ও শেষ ডেট তৈরি
      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      // তোমার ব্যাকেন্ডে `date` প্যারামিটার দিয়ে কুয়েরি করা হচ্ছে (পাস করা হচ্ছে রেঞ্জ হ্যান্ডেল করার জন্য)
      // নোট: ব্যাকেন্ড যদি সিঙ্গেল ডেট নেয়, তবে লুপের ডাটা জেনারেট করার সময় ফ্রন্টএন্ডের এই ডাটা কলিং সাহায্য করবে।
      const res = await axios.get(`http://localhost:5000/api/routine?startDate=${startDate}&endDate=${endDate}`);
      
      // যদি তোমার ব্যাকেন্ড এখনো রেঞ্জ সাপোর্ট না করে শুধু অল ডাটা দেয়, তবে এই এপিআই-তে হিট করতে পারো:
      // const res = await axios.get(`http://localhost:5000/api/routine`);
      
      if (res.data?.success) {
        setAllRoutines(res.data.routines || []);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load routines from server. Please verify your backend API configuration.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyData(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear]);

  // ৩. ডাটা থেকে ইউনিক ক্লাস, শিফট এবং ব্যাচ জেনারেট করা (ড্রপডাউন ফিল্টারের জন্য)
  const filterOptions = useMemo(() => {
    const classes = new Set();
    const shifts = new Set();
    const batches = new Set();

    allRoutines.forEach(r => {
      if (r.classLevel) classes.add(r.classLevel);
      if (r.shift) shifts.add(r.shift);
      if (r.batch) batches.add(r.batch);
    });

    return {
      classes: Array.from(classes).sort(),
      shifts: Array.from(shifts),
      batches: Array.from(batches).sort()
    };
  }, [allRoutines]);

  // ৪. খাতার ছবির মতো Hierarchy স্ট্রাকচার তৈরি
  const groupedHierarchy = useMemo(() => {
    const groups = {};
    allRoutines.forEach(r => {
      const cls = r.classLevel;
      const sft = r.shift === 'firstShift' ? '1st Shift' : r.shift === 'secondShift' ? '2nd Shift' : '3rd Shift';
      const bch = r.batch;

      if (!groups[cls]) groups[cls] = {};
      if (!groups[cls][sft]) groups[cls][sft] = [];
      if (!groups[cls][sft].includes(bch)) {
        groups[cls][sft].push(bch);
      }
    });
    return groups;
  }, [allRoutines]);

  // ৫. ফ্ল্যাট ব্যাচ লিস্ট তৈরি (অ্যারো বাটন দিয়ে এক ব্যাচ থেকে অন্য ব্যাচে নেভিগেট করার জন্য)
  const flatBatchList = useMemo(() => {
    const list = [];
    Object.keys(groupedHierarchy).sort().forEach(cls => {
      Object.keys(groupedHierarchy[cls]).forEach(sft => {
        groupedHierarchy[cls][sft].forEach(bch => {
          list.push({ 
            classLevel: cls, 
            shift: sft === '1st Shift' ? 'firstShift' : sft === '2nd Shift' ? 'secondShift' : 'thirdShift', 
            batch: bch 
          });
        });
      });
    });
    return list;
  }, [groupedHierarchy]);

  // বর্তমান সিলেক্টেড ব্যাচের ইনডেক্স
  const currentBatchIndex = flatBatchList.findIndex(
    b => b.classLevel === filterClass && b.shift === filterShift && b.batch === filterBatch
  );

  // ৬. অ্যারো নেভিগেশন হ্যান্ডলার (< এবং >) -> শুধু ব্যাচ চেঞ্জ করবে
  const handlePrevBatch = () => {
    if (currentBatchIndex > 0) {
      const prev = flatBatchList[currentBatchIndex - 1];
      setFilterClass(prev.classLevel);
      setFilterShift(prev.shift);
      setFilterBatch(prev.batch);
    }
  };

  const handleNextBatch = () => {
    if (currentBatchIndex < flatBatchList.length - 1) {
      const next = flatBatchList[currentBatchIndex + 1];
      setFilterClass(next.classLevel);
      setFilterShift(next.shift);
      setFilterBatch(next.batch);
    }
  };

  // ৭. ২য় অফিশিয়াল ছবির মতো পুরো মাসের ৩০ দিনের টেবিল ডাটা তৈরি লজিক
  const monthlyTableData = useMemo(() => {
    if (!filterClass || !filterShift || !filterBatch) return [];
    
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const rows = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(selectedYear, selectedMonth - 1, day);
      
      // YYYY-MM-DD ফরম্যাট লোকাল টাইম জোনে ঠিক রাখা
      const yyyy = dateObj.getFullYear();
      const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
      const dd = String(dateObj.getDate()).padStart(2, '0');
      const dateString = `${yyyy}-${mm}-${dd}`;

      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });

      // ডাটাবেজের রুটিনের সাথে ম্যাচ করা
      const matchedRoutine = allRoutines.find(r => {
        const rDate = r.date ? r.date.split('T')[0] : '';
        return rDate === dateString && r.classLevel === filterClass && r.shift === filterShift && r.batch === filterBatch;
      });

      rows.push({
        dateDisplay: `${dd} ${dateObj.toLocaleDateString('en-US', { month: 'short' })}`,
        dayName,
        firstClass: matchedRoutine?.periods?.find(p => p.slotNumber === 1)?.subject || (dayName === 'Wednesday' ? '*' : '-'),
        secondClass: matchedRoutine?.periods?.find(p => p.slotNumber === 2)?.subject || (dayName === 'Wednesday' ? '*' : '-'),
      });
    }
    return rows;
  }, [filterClass, filterShift, filterBatch, allRoutines, selectedMonth, selectedYear]);

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 min-h-screen bg-[#0b1120] text-white font-sans">
      
      {/* -----------------------------------------
          TOP BAR: SELECT FILTERS & MONTH DROPDOWN
         ----------------------------------------- */}
      <div className="bg-[#161f30] p-5 rounded-2xl border border-slate-800 mb-8 shadow-xl space-y-4">
        
        {/* ফিল্টার কন্টেইনার রো */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* ১. ক্লাস ফিল্টার */}
          <div className="flex items-center gap-2 bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800">
            <Filter size={14} className="text-indigo-400" />
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full"
            >
              <option value="" className="bg-[#161f30]">Select Class</option>
              {filterOptions.classes.map(c => <option key={c} value={c} className="bg-[#161f30]">Class {c}</option>)}
            </select>
          </div>

          {/* ২. শিফট ফিল্টার */}
          <div className="flex items-center gap-2 bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800">
            <Clock size={14} className="text-indigo-400" />
            <select
              value={filterShift}
              onChange={(e) => setFilterShift(e.target.value)}
              className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full"
            >
              <option value="" className="bg-[#161f30]">Select Shift</option>
              <option value="firstShift" className="bg-[#161f30]">1st Shift</option>
              <option value="secondShift" className="bg-[#161f30]">2nd Shift</option>
              <option value="thirdShift" className="bg-[#161f30]">3rd Shift</option>
            </select>
          </div>

          {/* ৩. ব্যাচ ফিল্টার */}
          <div className="flex items-center gap-2 bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800">
            <Users size={14} className="text-indigo-400" />
            <select
              value={filterBatch}
              onChange={(e) => setFilterBatch(e.target.value)}
              className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full"
            >
              <option value="" className="bg-[#161f30]">Select Batch</option>
              {filterOptions.batches.map(b => <option key={b} value={b} className="bg-[#161f30]">{b}</option>)}
            </select>
          </div>

          {/* ৪. টপ মান্থ ড্রপডাউন */}
          <div className="flex items-center gap-2 bg-[#0b1120] px-3 py-2 rounded-xl border border-slate-800">
            <Calendar size={14} className="text-indigo-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer w-full"
            >
              {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, idx) => (
                <option key={idx} value={idx + 1} className="bg-[#161f30]">{m}</option>
              ))}
            </select>
          </div>

        </div>

        {/* অ্যারো নেভিগেশন (শুধুমাত্র যখন কোনো নির্দিষ্ট ব্যাচের মান্থলি টেবিল ভিউ অন থাকবে) */}
        {filterClass && filterShift && filterBatch && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
            <button
              onClick={handlePrevBatch}
              disabled={currentBatchIndex <= 0}
              className="flex items-center gap-1 px-3 py-1.5 bg-[#0b1120] hover:bg-indigo-600 disabled:opacity-40 disabled:hover:bg-[#0b1120] text-xs font-bold rounded-lg border border-slate-800 transition-all"
            >
              <ChevronLeft size={16} /> Prev Batch
            </button>

            <div className="text-center">
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block">Active View</span>
              <span className="text-sm font-black text-white font-mono">
                Class {filterClass} ({filterBatch}) - {filterShift === 'secondShift' ? '2nd Shift' : '1st Shift'}
              </span>
            </div>

            <button
              onClick={handleNextBatch}
              disabled={currentBatchIndex >= flatBatchList.length - 1}
              className="flex items-center gap-1 px-3 py-1.5 bg-[#0b1120] hover:bg-indigo-600 disabled:opacity-40 disabled:hover:bg-[#0b1120] text-xs font-bold rounded-lg border border-slate-800 transition-all"
            >
              Next Batch <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* ERROR & LOADING HANDLERS */}
      {error && <div className="p-4 rounded-xl mb-6 flex items-center gap-3 text-sm font-bold bg-red-500/10 border border-red-500/20 text-red-400"><AlertCircle size={18} />{error}</div>}
      {loading && <div className="flex flex-col items-center justify-center py-20 text-slate-400"><RefreshCw className="animate-spin mb-3 text-indigo-500" size={36} /><span className="text-sm">Loading Schedule Data...</span></div>}

      {/* -----------------------------------------
          VIEW 1: DEFAULT HIERARCHY LIST VIEW (হাতে আঁকা ছবির লেআউট)
         ----------------------------------------- */}
      {!loading && (!filterClass || !filterShift || !filterBatch) && (
        <div className="bg-[#161f30] p-6 md:p-8 rounded-[2rem] border border-slate-800 shadow-2xl space-y-8">
          <div className="flex items-center gap-2 text-indigo-400 text-xs uppercase tracking-widest font-black border-b border-slate-800/80 pb-4">
            <Grid size={16} /> Select options above or click a Batch box below to open Monthly Sheet
          </div>

          {Object.keys(groupedHierarchy).length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">No active routines built for this month.</div>
          ) : (
            Object.keys(groupedHierarchy).sort().map(classKey => (
              <div key={classKey} className="space-y-4">
                {/* খাতার ড্রয়িং এর মতো ক্লাস হেডার */}
                <h3 className="text-2xl font-black text-white tracking-tight">
                  class : {classKey}
                </h3>
                
                {/* শিফট ও ব্যাচ কালেকশন */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-2">
                  {Object.keys(groupedHierarchy[classKey]).map(shiftKey => (
                    <div key={shiftKey} className="space-y-2">
                      {/* খাতার মতো আন্ডারলাইন করা শিফটের নাম */}
                      <h4 className="text-sm font-black text-slate-400 underline decoration-indigo-500 decoration-2 underline-offset-4 tracking-wide">
                        {shiftKey}
                      </h4>

                      {/* ব্যাচের চারকোনা বক্সসমূহ */}
                      <div className="flex flex-wrap gap-3 pt-2">
                        {groupedHierarchy[classKey][shiftKey].map(batchName => (
                          <button
                            key={batchName}
                            onClick={() => {
                              setFilterClass(classKey);
                              setFilterShift(shiftKey === '1st Shift' ? 'firstShift' : shiftKey === '2nd Shift' ? 'secondShift' : 'thirdShift');
                              setFilterBatch(batchName);
                            }}
                            className="bg-[#0b1120] hover:bg-indigo-600 border border-slate-800 hover:border-indigo-500 text-slate-200 hover:text-white font-bold px-5 py-2 rounded-lg text-xs transition-all shadow-md active:scale-95"
                          >
                            {batchName}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <hr className="border-slate-800/60 my-6" />
              </div>
            ))
          )}
        </div>
      )}

      {/* -----------------------------------------
          VIEW 2: THE MONTHLY SHEET TABLE VIEW (২য় অফিশিয়াল টেবিল ছবির লেআউট)
         ----------------------------------------- */}
      {!loading && filterClass && filterShift && filterBatch && (
        <div className="bg-[#161f30] rounded-[2rem] border border-slate-800 shadow-2xl overflow-hidden animate-fadeIn">
          
          {/* টেবিল হেডার ব্যানার (এখানেই ডাইনামিক মাসের নাম অ্যাড করা হয়েছে) */}
          <div className="p-6 text-center border-b border-slate-800 bg-[#0f172a]">
            <h1 className="text-xl md:text-2xl font-black uppercase tracking-wider text-white">Medics Private Program</h1>
            
            {/* ড্রপডাউন থেকে সিলেক্ট করা মাসের নাম এখানে ডাইনামিকালি বসবে */}
            <p className="text-sm text-indigo-400 font-bold mt-1">
              Class & Exam Schedule of {
                ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][selectedMonth - 1]
              }
            </p>
            
            <div className="mt-3 text-sm bg-indigo-600/20 text-indigo-300 px-4 py-1.5 rounded-full inline-block font-black border border-indigo-500/30">
              Class {filterClass} : {filterShift === 'secondShift' ? '2nd Shift' : filterShift === 'firstShift' ? '1st Shift' : '3rd Shift'} ({filterBatch})
            </div>
          </div>

          {/* রিমোট মেগা টেবিল */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0b1120] border-b border-slate-800 text-[11px] font-black tracking-wider uppercase text-slate-400 text-center">
                  <th className="py-3 px-4 border-r border-slate-800 w-24">Date</th>
                  <th className="py-3 px-4 border-r border-slate-800 w-28">Day</th>
                  <th className="py-3 px-4 border-r border-slate-800">1st Class</th>
                  <th className="py-3 px-4 border-r border-slate-800">2nd Class</th>
                  <th className="py-3 px-4 border-r border-slate-800 hidden md:table-cell w-44">Daily Class Test</th>
                  <th className="py-3 px-4 hidden lg:table-cell w-52">Chapter Exam</th>
                </tr>
              </thead>
              <tbody className="text-xs font-medium divide-y divide-slate-800 text-center">
                {monthlyTableData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#0b1120]/40 transition-colors">
                    <td className="py-2.5 px-4 border-r border-slate-800 font-mono text-slate-300">{row.dateDisplay}</td>
                    <td className={`py-2.5 px-4 border-r border-slate-800 font-bold ${row.dayName === 'Friday' ? 'text-red-400' : 'text-slate-400'}`}>{row.dayName}</td>
                    <td className="py-2.5 px-4 border-r border-slate-800 font-bold text-white bg-[#0b1120]/10">{row.firstClass}</td>
                    <td className="py-2.5 px-4 border-r border-slate-800 font-bold text-white bg-[#0b1120]/10">{row.secondClass}</td>
                    
                    {/* নোটিশ কলামসমূহ (২য় ইমেজ অনুযায়ী হুবহু প্রথম রো-তে স্টিকি) */}
                    <td className="py-2.5 px-4 border-r border-slate-800 text-[10px] text-slate-400 hidden md:table-cell text-left font-normal leading-relaxed">
                      {idx === 0 ? "পূর্বের ক্লাসের লেকচারের টপিকের উপর বহুনির্বাচনি অথবা সংক্ষিপ্ত প্রশ্নে প্রতিদিন ১০ নাম্বারের পরীক্ষা হবে।" : ""}
                    </td>
                    <td className="py-2.5 px-4 text-[10px] text-slate-400 hidden lg:table-cell text-left font-normal leading-relaxed">
                      {idx === 0 ? "একটি অধ্যায় শেষ হলে ঐ অধ্যায়ের উপর শিক্ষা বোর্ড স্ট্যান্ডার্ড প্রশ্নে অধ্যায়ভিত্তিক পরীক্ষা নেওয়া হবে। তারিখ ক্লাসে জানিয়ে দেওয়া হবে।" : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ফুটার নোটস */}
          <div className="p-6 bg-[#0b1120]/60 border-t border-slate-800 text-[11px] text-slate-400 space-y-1.5 font-normal">
            <div className="flex items-start gap-1.5 text-indigo-400 font-bold mb-1"><Info size={14}/> প্রিয় শিক্ষার্থী...</div>
            <div>*** ক্লাস শুরু হবে বিকাল ৩ টায়, উপস্থিতি নেয়া ও ডেইলি এক্সাম সহকারে প্রায় ৪:৪৫ এ ছুটি হবে (কয়েক মিনিট কমবেশি)।</div>
            <div>*** যেদিন অধ্যায় ভিত্তিক পরীক্ষা থাকবে সেদিন ২ টা থেকে শুরু হবে।</div>
            <div>*** যেদিন অতিরিক্ত ক্লাস থাকবে সেদিনও ২ টা থেকে শুরু হবে।</div>
            <div>*** পরীক্ষা খাতা ফিরিয়ে দেয়া, টিচার কোনদিন একটু বেশি পড়ানো, নামাজের বিরতি ইত্যাদি কারণে ৫-১০ মিনিট অতিরিক্ত সময় লাগতে পারে।</div>
          </div>

          {/* ব্যাক টু মেইন লিস্ট বাটন */}
          <div className="p-4 bg-[#0b1120] text-center">
            <button
              onClick={() => { setFilterClass(''); setFilterShift(''); setFilterBatch(''); }}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-1.5 px-4 rounded-xl transition-all"
            >
              ← Back to Main Classes Grid
            </button>
          </div>

        </div>
      )}

    </div>
  );
};

export default MonthlyRoutine;