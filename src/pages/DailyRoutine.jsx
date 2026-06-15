import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Calendar, Plus, RefreshCw, User, X, Download, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import axios from 'axios';
import html2canvas from 'html2canvas';
import html2pdf from 'html2pdf.js';

const DailyRoutine = () => {
  const reportRef = useRef(null);
  const hiddenDateInputRef = useRef(null);

  // 1. States
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Default Period Times State (with LocalStorage Backup)
  const [periodTimes, setPeriodTimes] = useState(() => {
    const savedTimes = localStorage.getItem('routine_period_times');
    return savedTimes ? JSON.parse(savedTimes) : {
      1: { start: '08:00', end: '08:45' },
      2: { start: '08:45', end: '09:30' },
      3: { start: '09:30', end: '10:15' },
      4: { start: '10:15', end: '11:00' }
    };
  });

  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [applyToAll, setApplyToAll] = useState(true);

  // Batch and Layout Ordering States
  const [batchOrder, setBatchOrder] = useState({});
  const [isCellModalOpen, setIsCellModalOpen] = useState(false);
  const [activeCell, setActiveCell] = useState(null);

  const [bottomFormData, setBottomFormData] = useState({
    classLevel: '', shift: 'firstShift', batch: '', slotNumber: 1, type: 'Class', subject: '', teacher: ''
  });

  // 2. Date Format Helper (DD/MM/YYYY)
  const formatToDDMMYYYY = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  // Helper to safely append 'Sir' to teacher names without duplication
  const formatTeacherName = (nameData) => {
    if (!nameData) return '-';
    let name = typeof nameData === 'object' ? nameData.name || nameData.title || '-' : nameData;
    
    name = name.trim();
    if (name === '-' || name === '') return '-';

    const lowerName = name.toLowerCase();
    if (lowerName.endsWith('sir') || lowerName.endsWith('madam')) {
      return name;
    }
    
    return `${name} Sir`;
  };

  // 3. API Data Fetcher
  const fetchDailyData = async (date) => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`http://localhost:5000/api/routine?startDate=${date}&endDate=${date}`);
      if (res.data?.success) {
        setRoutines(res.data.routines || []);
        if (res.data.savedPeriodTimes) {
          setPeriodTimes(res.data.savedPeriodTimes);
          localStorage.setItem('routine_period_times', JSON.stringify(res.data.savedPeriodTimes));
        }
      }
    } catch (err) {
      console.log('Backend sync bypassed, running smooth local fallback.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyData(selectedDate);
  }, [selectedDate]);

  // 4. Structuring Routine Tree Data with Dynamic Shift Mapping & Alignment (CRITICAL SHIFT FIX)
  const organizedData = useMemo(() => {
    const tree = {};
    
    routines.forEach(r => {
      const cls = r.classLevel || 'Unknown';
      const bch = r.batch || 'Unknown';
      const currentShift = (r.shift || 'firstShift').toLowerCase();
      
      if (!tree[cls]) tree[cls] = {};

      // স্টেপ ১: ৪টি পিরিয়ডের ব্ল্যাঙ্ক ম্যাপ তৈরি
      const periodsMap = { 1: null, 2: null, 3: null, 4: null };

      // স্টেপ ২: ডাটাবেজ থেকে রিয়াল ডেটা সরাসরি নির্দিষ্ট স্লটে বসানো
      if (r.periods) {
        r.periods.forEach(p => {
          const slot = p.slotNumber;
          if (slot >= 1 && slot <= 4) {
            periodsMap[slot] = {
              type: p.type || 'Class',
              subject: p.subject,
              teacher: p.teacher,
              time: periodTimes[slot]
            };
          }
        });
      }

      // স্টেপ ৩: শিফটের স্পেসিফিক রুলস অনুযায়ী খালি জায়গাগুলোতে Gap বা ডিফল্ট স্টেট বসানো
      for (let slot = 1; slot <= 4; slot++) {
        if (!periodsMap[slot]) {
          // রুলস ১: ২য় শিফটে ১ম এবং ৪র্থ পিরিয়ড সবসময় ফাঁকা (Gap) থাকবে
          if (currentShift === 'secondshift' && (slot === 1 || slot === 4)) {
            periodsMap[slot] = { type: 'Gap', subject: 'No Class (Gap)', teacher: '-' };
          } 
          // রুলস ২: ৩য় শিফটে ৩য় এবং ৪র্থ পিরিয়ড সবসময় ফাঁকা (Gap) থাকবে
          else if (currentShift === 'thirdshift' && (slot === 3 || slot === 4)) {
            periodsMap[slot] = { type: 'Gap', subject: 'No Class (Gap)', teacher: '-' };
          }
          // যেকোনো সাধারণ খালি স্লটের জন্য ডিফল্ট গ্যাপ
          else {
            periodsMap[slot] = { type: 'Gap', subject: 'No Class (Gap)', teacher: '-' };
          }
        }
      }

      tree[cls][bch] = {
        shift: r.shift || 'firstShift',
        routineId: r._id,
        periods: periodsMap
      };
    });
    
    return tree;
  }, [routines, periodTimes]);

  // 5. Left/Right Class Slot Swapping Logic
  const moveClassSlot = async (classKey, batchKey, currentSlot, direction) => {
    const targetSlot = direction === 'left' ? currentSlot - 1 : currentSlot + 1;
    if (targetSlot < 1 || targetSlot > 4) return;

    const batchInfo = organizedData[classKey]?.[batchKey];
    if (!batchInfo) return;

    const currentData = batchInfo.periods[currentSlot];
    const targetData = batchInfo.periods[targetSlot];

    const updatedPeriods = [1, 2, 3, 4].map(slot => {
      if (slot === currentSlot) {
        return targetData ? { slotNumber: currentSlot, ...targetData, time: periodTimes[currentSlot] } : { slotNumber: currentSlot, type: 'Gap', subject: 'No Class (Gap)', teacher: '-' };
      }
      if (slot === targetSlot) {
        return currentData ? { slotNumber: targetSlot, ...currentData, time: periodTimes[targetSlot] } : { slotNumber: targetSlot, type: 'Gap', subject: 'No Class (Gap)', teacher: '-' };
      }
      return batchInfo.periods[slot] ? { slotNumber: slot, ...batchInfo.periods[slot], time: periodTimes[slot] } : null;
    }).filter(Boolean);

    try {
      const payload = {
        date: selectedDate,
        classLevel: classKey,
        batch: batchKey,
        shift: batchInfo.shift,
        overwritePeriods: true,
        periods: updatedPeriods
      };

      const res = await axios.post('http://localhost:5000/api/routine', payload);
      if (res.data?.success) {
        setSuccessMessage(`Successfully shifted class slot for batch ${batchKey}!`);
        fetchDailyData(selectedDate);
      }
    } catch (err) {
      setRoutines(prev => prev.map(r => {
        if (r.classLevel === classKey && r.batch === batchKey) {
          return { ...r, periods: updatedPeriods };
        }
        return r;
      }));
      setSuccessMessage(`Shifted class slot updated inside browser runtime cache.`);
    }
  };

  // 6. Time Config Permanent Save
  const handleTimeSave = async (e) => {
    e.preventDefault();
    const { slot, start, end } = editingSlot;
    
    const updatedTimes = { ...periodTimes, [slot]: { start, end } };
    localStorage.setItem('routine_period_times', JSON.stringify(updatedTimes));
    setPeriodTimes(updatedTimes);

    try {
      await axios.post('http://localhost:5000/api/routine/save-times', {
        date: selectedDate,
        periodTimes: updatedTimes,
        applyToAll: applyToAll
      });
      setSuccessMessage(`Period ${slot} operational timeline updated successfully!`);
    } catch (err) {
      setSuccessMessage(`Period ${slot} time updated in local cache storage.`);
    }
    setIsTimeModalOpen(false);
  };

  // 7. Individual Cell Entry Update Trigger
  const handleCellSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        date: selectedDate,
        classLevel: activeCell.classLevel,
        batch: activeCell.batch,
        shift: activeCell.shift || 'firstShift',
        periods: [
          {
            slotNumber: activeCell.slot,
            type: activeCell.type,
            subject: activeCell.type === 'Gap' ? 'No Class (Gap)' : activeCell.subject,
            teacher: activeCell.type === 'Gap' ? '-' : activeCell.teacher,
            time: periodTimes[activeCell.slot]
          }
        ]
      };

      const res = await axios.post('http://localhost:5000/api/routine', payload);
      if (res.data?.success) {
        setSuccessMessage("Cell schedule updated successfully!");
        setIsCellModalOpen(false);
        fetchDailyData(selectedDate);
      }
    } catch (err) {
      setError("Failed to sync structural cell updates.");
    }
  };

  // 8. Quick Add Bottom Form Ingestion
  const handleBottomFormSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        date: selectedDate,
        classLevel: bottomFormData.classLevel,
        batch: bottomFormData.batch,
        shift: bottomFormData.shift,
        periods: [{
          slotNumber: Number(bottomFormData.slotNumber),
          type: bottomFormData.type,
          subject: bottomFormData.type === 'Gap' ? 'No Class (Gap)' : bottomFormData.subject,
          teacher: bottomFormData.type === 'Gap' ? '-' : bottomFormData.teacher,
          time: periodTimes[bottomFormData.slotNumber]
        }]
      };

      const res = await axios.post('http://localhost:5000/api/routine', payload);
      if (res.data?.success) {
        setSuccessMessage("Data row configuration successfully injected!");
        setBottomFormData({ classLevel: '', shift: 'firstShift', batch: '', slotNumber: 1, type: 'Class', subject: '', teacher: '' });
        fetchDailyData(selectedDate);
      }
    } catch (err) {
      setError("Failed to append structural dashboard row entry.");
    }
  };

  // 9. Row Stack Ordering
  const moveBatch = (classKey, index, direction) => {
    const batches = Object.keys(organizedData[classKey]).sort();
    const currentOrder = batchOrder[classKey] || batches;
    const newOrder = [...currentOrder];
    
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;

    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIndex];
    newOrder[targetIndex] = temp;

    setBatchOrder(prev => ({ ...prev, [classKey]: newOrder }));
  };

  // 10. 12-Hour Parser Metric Output Helper
  const convertTo12Hour = (timeStr) => {
    if (!timeStr) return '--:--';
    const [hoursStr, minutes] = timeStr.split(':');
    let hours = parseInt(hoursStr, 10);
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const strHours = hours < 10 ? '0' + hours : hours;
    return `${strHours}:${minutes} ${ampm}`;
  };

  // 11. Graphical Export Controls
  const exportToJPG = () => {
    if (!reportRef.current) return;
    html2canvas(reportRef.current, { backgroundColor: '#0b1120', scale: 2, logging: false, useCORS: true }).then(canvas => {
      const link = document.createElement('a');
      link.download = `Daily_Routine_${formatToDDMMYYYY(selectedDate).replace(/\//g, '-')}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      link.click();
    }).catch(() => setError("Export process failed initialization."));
  };

  const exportToPDF = () => {
    if (!reportRef.current) return;
    const opt = {
      margin: 8,
      filename: `Daily_Routine_${formatToDDMMYYYY(selectedDate).replace(/\//g, '-')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#0b1120' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    };
    html2pdf().from(reportRef.current).set(opt).save();
  };

  const renderFieldData = (data) => {
    if (!data) return '-';
    if (typeof data === 'object') return data.name || data.title || '-';
    return data;
  };

  const dayName = new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long' });

  return (
    <div style={{ backgroundColor: '#0b1120', color: '#ffffff' }} className="max-w-7xl mx-auto p-4 md:p-6 min-h-screen font-sans">
      
      {/* TOP CONTROLS PANEL */}
      <div style={{ backgroundColor: '#161f30', borderColor: '#1e293b' }} className="p-4 rounded-2xl border mb-6 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <Calendar style={{ color: '#6366f1' }} size={20} />
          <div 
            onClick={() => hiddenDateInputRef.current && hiddenDateInputRef.current.showPicker()}
            style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }}
            className="text-base font-black px-4 py-2 rounded-xl border flex items-center justify-between gap-6 cursor-pointer select-none min-w-[160px]"
          >
            <span>{formatToDDMMYYYY(selectedDate)}</span>
            <span style={{ color: '#64748b', fontSize: '11px' }}>▼</span>
          </div>
          <input ref={hiddenDateInputRef} type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="absolute opacity-0 pointer-events-none w-0 h-0" />
          <span style={{ color: '#94a3b8' }} className="text-sm font-bold capitalize">({dayName})</span>
        </div>

        {/* EXPORT BUTTONS */}
        <div className="flex gap-2">
          <button onClick={exportToJPG} style={{ backgroundColor: '#10b981' }} className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl text-white">
            <Download size={14} /> Save JPG
          </button>
          <button onClick={exportToPDF} style={{ backgroundColor: '#e11d48' }} className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl text-white">
            <Download size={14} /> Save PDF
          </button>
          <button onClick={() => fetchDailyData(selectedDate)} style={{ backgroundColor: '#1e293b' }} className="p-2.5 rounded-xl text-white"><RefreshCw size={14} /></button>
        </div>
      </div>

      {error && <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.2)', color: '#f87171' }} className="p-3 border text-xs rounded-xl mb-4">{error}</div>}
      {successMessage && <div style={{ backgroundColor: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.2)', color: '#34d399' }} className="p-3 border text-xs rounded-xl mb-4">{successMessage}</div>}

      {/* ROUTINE GRAPHIC BOX */}
      <div ref={reportRef} style={{ backgroundColor: '#0b1120' }} className="space-y-8 p-2">
        {Object.keys(organizedData).sort().map(classKey => {
          const defaultBatches = Object.keys(organizedData[classKey]).sort();
          const orderedBatches = batchOrder[classKey] || defaultBatches;

          return (
            <div key={classKey} style={{ backgroundColor: '#161f30', borderColor: '#1e293b' }} className="rounded-2xl border overflow-hidden shadow-xl">
              <div style={{ backgroundColor: '#0f172a', borderBottom: '1px solid #1e293b' }} className="text-center py-2.5">
                <h2 style={{ color: '#818cf8', margin: 0 }} className="text-xs font-black tracking-widest uppercase">
                  ❖ CLASS: {classKey} ({formatToDDMMYYYY(selectedDate)})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table style={{ borderCollapse: 'collapse', width: '100%' }} className="text-center table-fixed min-w-[800px]">
                  <thead>
                    <tr style={{ backgroundColor: '#0b1120', borderBottom: '1px solid #1e293b' }}>
                      <th style={{ padding: '12px 8px', width: '150px', color: '#94a3b8' }} className="text-xs font-bold">Batch / Shift</th>
                      
                      {[1, 2, 3, 4].map(slot => (
                        <th key={slot} style={{ padding: '8px', borderLeft: '1px solid #1e293b' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <span onClick={() => {
                              setEditingSlot({ slot, start: periodTimes[slot].start, end: periodTimes[slot].end });
                              setIsTimeModalOpen(true);
                            }} style={{ color: '#94a3b8', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                              {slot === 1 ? '1st' : slot === 2 ? '2nd' : slot === 3 ? '3rd' : '4th'} Period
                            </span>
                            <span style={{ color: '#818cf8', fontSize: '9px', fontFamily: 'monospace', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                              <Clock size={10} /> {convertTo12Hour(periodTimes[slot].start)} - {convertTo12Hour(periodTimes[slot].end)}
                            </span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orderedBatches.map((batchKey, bIdx) => {
                      const batchInfo = organizedData[classKey][batchKey];
                      if (!batchInfo) return null;

                      return (
                        <tr key={batchKey} style={{ borderBottom: '1px solid #1e293b' }}>
                          <td style={{ backgroundColor: '#0f172a', padding: '10px', textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'between' }} className="group">
                            <div>
                              <span style={{ color: '#ffffff', fontWeight: '900', display: 'block' }}>{batchKey}</span>
                              <span style={{ color: '#64748b', fontSize: '9px' }} className="capitalize">
                                {batchInfo.shift === 'secondShift' ? '2nd Shift' : batchInfo.shift === 'thirdShift' ? '3rd Shift' : '1st Shift'}
                              </span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column' }} className="opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => moveBatch(classKey, bIdx, 'up')} style={{ color: '#64748b', padding: '2px' }}><ArrowUp size={11} /></button>
                              <button onClick={() => moveBatch(classKey, bIdx, 'down')} style={{ color: '#64748b', padding: '2px' }}><ArrowDown size={11} /></button>
                            </div>
                          </td>

                          {/* Cell Rendering Layout */}
                          {[1, 2, 3, 4].map(slot => {
                            const current = batchInfo.periods[slot];
                            
                            let cellStyle = { backgroundColor: '#131c2e', borderColor: '#22324d', color: '#ffffff', borderStyle: 'solid', borderWidth: '1px' };
                            if (current?.type === 'Exam') {
                              cellStyle = { backgroundColor: '#2d121c', borderColor: '#5c1d33', color: '#fda4af', borderStyle: 'solid', borderWidth: '1px' };
                            } else if (current?.type === 'Gap' || !current) {
                              cellStyle = { backgroundColor: '#181f2b', borderColor: '#262f3f', color: '#64748b', borderStyle: 'solid', borderWidth: '1px' };
                            }

                            return (
                              <td key={slot} style={{ padding: '6px', borderLeft: '1px solid #1e293b' }} className="group/cell relative">
                                <div className="absolute top-1 left-0 right-0 justify-between px-2 hidden group-hover/cell:flex z-10">
                                  <button 
                                    disabled={slot === 1}
                                    onClick={(e) => { e.stopPropagation(); moveClassSlot(classKey, batchKey, slot, 'left'); }}
                                    style={{ backgroundColor: '#1e293b', color: slot === 1 ? '#334155' : '#818cf8', cursor: slot === 1 ? 'not-allowed' : 'pointer' }}
                                    className="p-1 rounded-md border border-slate-700 shadow-md hover:scale-105"
                                  >
                                    <ArrowLeft size={11} />
                                  </button>
                                  <button 
                                    disabled={slot === 4}
                                    onClick={(e) => { e.stopPropagation(); moveClassSlot(classKey, batchKey, slot, 'right'); }}
                                    style={{ backgroundColor: '#1e293b', color: slot === 4 ? '#334155' : '#818cf8', cursor: slot === 4 ? 'not-allowed' : 'pointer' }}
                                    className="p-1 rounded-md border border-slate-700 shadow-md hover:scale-105"
                                  >
                                    <ArrowRight size={11} />
                                  </button>
                                </div>

                                <div 
                                  onClick={() => {
                                    setActiveCell({ classLevel: classKey, batch: batchKey, shift: batchInfo.shift, slot, type: current?.type || 'Class', subject: current?.subject && current.type !== 'Gap' ? current.subject : '', teacher: current?.teacher && current.type !== 'Gap' ? current.teacher : '' });
                                    setIsCellModalOpen(true);
                                  }}
                                  style={{ ...cellStyle, borderRadius: '6px', padding: '6px', minHeight: '45px', display: 'flex', flexDirection: 'column', justifyContent: 'center', cursor: 'pointer' }}
                                >
                                  {current && current.type !== 'Gap' ? (
                                    <>
                                      <div style={{ fontWeight: '900', fontSize: '11px', textTransform: 'uppercase' }}>
                                        {current.type === 'Exam' ? `📝 EXAM: ` : ''}{renderFieldData(current.subject)}
                                      </div>
                                      <div style={{ color: '#94a3b8', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', marginTop: '2px' }}>
                                        <User size={9} /> {formatTeacherName(current.teacher)}
                                      </div>
                                    </>
                                  ) : (
                                    <span style={{ color: '#475569', fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace' }}>No Class (Gap)</span>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* BOTTOM PANEL */}
      <div style={{ backgroundColor: '#161f30', borderColor: '#1e293b' }} className="mt-8 border rounded-2xl p-5 shadow-2xl">
        <div style={{ borderColor: '#1e293b' }} className="flex items-center gap-2 mb-4 border-b pb-3">
          <Plus style={{ color: '#6366f1' }} size={18} />
          <h3 className="font-black text-sm uppercase tracking-wider text-slate-200">Quick Add Section</h3>
        </div>
        <form onSubmit={handleBottomFormSubmit} className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-400 font-bold mb-1">Class *</label>
            <input type="text" required placeholder="e.g. 6" value={bottomFormData.classLevel} onChange={(e) => setBottomFormData({...bottomFormData, classLevel: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2 outline-none font-bold"/>
          </div>
          <div>
            <label className="block text-slate-400 font-bold mb-1">Batch *</label>
            <input type="text" required placeholder="e.g. Electron 2" value={bottomFormData.batch} onChange={(e) => setBottomFormData({...bottomFormData, batch: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2 outline-none font-bold"/>
          </div>
          <div>
            <label className="block text-slate-400 font-bold mb-1">Shift Selection *</label>
            <select value={bottomFormData.shift} onChange={(e) => setBottomFormData({...bottomFormData, shift: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2 outline-none font-bold">
              <option value="firstShift">1st Shift (Standard - Full Open)</option>
              <option value="secondShift">2nd Shift (1st & 4th Period Gap)</option>
              <option value="thirdShift">3rd Shift (3rd & 4th Period Gap)</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 font-bold mb-1">Slot *</label>
            <select value={bottomFormData.slotNumber} onChange={(e) => setBottomFormData({...bottomFormData, slotNumber: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2 outline-none font-bold">
              <option value={1}>1st Period</option>
              <option value={2}>2nd Period</option>
              <option value={3}>3rd Period</option>
              <option value={4}>4th Period</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 font-bold mb-1">Type *</label>
            <select value={bottomFormData.type} onChange={(e) => setBottomFormData({...bottomFormData, type: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2 outline-none font-bold">
              <option value="Class">Regular Class</option>
              <option value="Exam">Exam Routine</option>
              <option value="Gap">Gap (No Class)</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="block text-slate-400 font-bold mb-1">Subject / Exam Title</label>
            <input type="text" disabled={bottomFormData.type === 'Gap'} placeholder="e.g. Math" value={bottomFormData.subject} onChange={(e) => setBottomFormData({...bottomFormData, subject: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2 outline-none font-bold disabled:opacity-50"/>
          </div>
          <div className="md:col-span-2">
            <label className="block text-slate-400 font-bold mb-1">Teacher / Invigilator</label>
            <input type="text" disabled={bottomFormData.type === 'Gap'} placeholder="e.g. Asif" value={bottomFormData.teacher} onChange={(e) => setBottomFormData({...bottomFormData, teacher: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2 outline-none font-bold disabled:opacity-50"/>
          </div>
          <div className="col-span-2 md:col-span-4 flex justify-end pt-2">
            <button type="submit" style={{ backgroundColor: '#4f46e5' }} className="px-6 py-2 text-white font-bold rounded-xl shadow-lg">+ Save & Inject to Routine</button>
          </div>
        </form>
      </div>

      {/* CELL MODAL */}
      {isCellModalOpen && activeCell && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div style={{ backgroundColor: '#161f30', borderColor: '#1e293b' }} className="rounded-2xl border w-full max-w-sm overflow-hidden shadow-2xl">
            <div style={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }} className="px-4 py-3 flex justify-between items-center border-b">
              <span style={{ color: '#818cf8' }} className="font-bold text-xs">Modify: P{activeCell.slot} - {activeCell.batch}</span>
              <button onClick={() => setIsCellModalOpen(false)} className="text-white"><X size={16}/></button>
            </div>
            <form onSubmit={handleCellSave} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-bold">Cell Routine Type</label>
                <select value={activeCell.type} onChange={(e) => setActiveCell({...activeCell, type: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2">
                  <option value="Class">Class</option>
                  <option value="Exam">Exam</option>
                  <option value="Gap">Gap</option>
                </select>
              </div>
              {activeCell.type !== 'Gap' && (
                <>
                  <div>
                    <label className="block text-slate-400 mb-1 font-bold">Subject / Name</label>
                    <input type="text" required value={activeCell.subject} onChange={(e) => setActiveCell({...activeCell, subject: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2"/>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-bold">Teacher / Duty</label>
                    <input type="text" required value={activeCell.teacher} onChange={(e) => setActiveCell({...activeCell, teacher: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2"/>
                  </div>
                </>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="submit" style={{ backgroundColor: '#4f46e5' }} className="px-4 py-1.5 text-white font-bold rounded-lg">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TIME MODAL */}
      {isTimeModalOpen && editingSlot && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div style={{ backgroundColor: '#161f30', borderColor: '#1e293b' }} className="rounded-2xl border w-full max-w-sm overflow-hidden">
            <div style={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }} className="p-3 border-b flex justify-between items-center">
              <span style={{ color: '#818cf8' }} className="font-bold text-xs">Set Slot {editingSlot.slot} Time</span>
              <button onClick={() => setIsTimeModalOpen(false)} className="text-white"><X size={16}/></button>
            </div>
            <form onSubmit={handleTimeSave} className="p-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Start Time</label>
                  <input type="time" value={editingSlot.start} onChange={(e) => setEditingSlot({...editingSlot, start: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2"/>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">End Time</label>
                  <input type="time" value={editingSlot.end} onChange={(e) => setEditingSlot({...editingSlot, end: e.target.value})} style={{ backgroundColor: '#0b1120', borderColor: '#1e293b', color: '#ffffff' }} className="w-full border rounded-lg p-2"/>
                </div>
              </div>
              <div style={{ backgroundColor: '#0b1120', borderColor: '#1e293b' }} className="flex items-center gap-2 p-2 rounded-lg border">
                <input type="checkbox" id="applyAll" checked={applyToAll} onChange={(e) => setApplyToAll(e.target.checked)} className="cursor-pointer" />
                <label htmlFor="applyAll" className="text-slate-400 cursor-pointer">Apply this time to all classes instantly</label>
              </div>
              <div className="flex justify-end">
                <button type="submit" style={{ backgroundColor: '#4f46e5' }} className="px-4 py-1.5 text-white font-bold rounded-lg">Apply Time</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default DailyRoutine;