'use client'

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import QuickAddJobModal from './QuickAddJobModal';
import EditJobModal from './EditJobModal';

export type Engineer = {
  id: string;
  full_name: string;
  nickname?: string;
  role: string;
};

interface Job {
  id: string;
  ticket_number: string;
  requested_start_time: string;
  status: string;
  contractor?: { name: string };
  allocations: { engineer: { id: string } }[];
}

interface Resource {
  id: string;
  name?: string;
  full_name?: string;
}

export default function WeeklyScheduleGrid({ 
  engineers, 
  jobs, 
  clients = [], 
  contractors = [] 
}: { 
  engineers: Engineer[], 
  jobs: Job[], 
  clients?: Resource[], 
  contractors?: Resource[] 
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<{ dateStr: string, engineerId: string } | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleCellClick = (dayObj: Date, engId: string, isPM: boolean) => {
    const year = dayObj.getFullYear();
    const month = String(dayObj.getMonth() + 1).padStart(2, '0');
    const day = String(dayObj.getDate()).padStart(2, '0');
    const hours = isPM ? '14' : '09';
    const localISO = `${year}-${month}-${day}T${hours}:00:00`;

    setSelectedSlot({
      dateStr: localISO,
      engineerId: engId
    });
  };

  // Generate 14 days (Monday to Sunday next week)
  const weekDays = useMemo(() => {
    const today = new Date();
    today.setDate(today.getDate() + (weekOffset * 7));
    const currentDay = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    
    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);
    monday.setHours(0, 0, 0, 0);

    const days = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
      
      days.push({
        dateObj: d,
        dateStr: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).replace(' ', '-'), // e.g., 18-May
        dayName: d.toLocaleDateString('en-GB', { weekday: 'long' }), // e.g., Monday
        isWeekend
      });
    }
    return days;
  }, [weekOffset]);

  // Helper to safely get local YYYY-MM-DD without UTC shift issues
  const getLocalYYYYMMDD = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Map jobs to a grid lookup: grid[dateKey][am/pm][engineerId] = Job[]
  const gridData = useMemo(() => {
    const grid: Record<string, Record<'AM' | 'PM', Record<string, Job[]>>> = {};

    // Initialize grid structure
    weekDays.forEach(day => {
      const dateKey = getLocalYYYYMMDD(day.dateObj);
      grid[dateKey] = { AM: {}, PM: {} };
      engineers.forEach(eng => {
        grid[dateKey].AM[eng.id] = [];
        grid[dateKey].PM[eng.id] = [];
      });
    });

    // Populate jobs
    jobs.forEach(job => {
      if (!job.requested_start_time) return;

      const jobDate = new Date(job.requested_start_time);
      const dateKey = getLocalYYYYMMDD(jobDate);
      
      if (!grid[dateKey]) return; // Job is not in the current week

      const isPM = jobDate.getHours() >= 12;
      const period = isPM ? 'PM' : 'AM';

      // Find allocated engineers for this job
      job.allocations?.forEach(alloc => {
        const engId = alloc.engineer?.id;
        if (engId && grid[dateKey][period][engId]) {
          grid[dateKey][period][engId].push(job);
        }
      });
    });

    return grid;
  }, [jobs, engineers, weekDays]);

  const getJobColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return { bg: 'rgba(16, 185, 129, 0.1)', text: 'var(--success)', border: 'rgba(16, 185, 129, 0.3)' };
      case 'finished':
        return { bg: 'rgba(139, 92, 246, 0.1)', text: '#6D28D9', border: 'rgba(139, 92, 246, 0.3)' };
      case 'cancelled':
        return { bg: 'rgba(239, 68, 68, 0.1)', text: 'var(--danger)', border: 'rgba(239, 68, 68, 0.3)' };
      case 'ongoing':
        return { bg: 'rgba(120, 53, 15, 0.1)', text: '#78350F', border: 'rgba(120, 53, 15, 0.3)' };
      case 'scheduled':
      default:
        return { bg: 'rgba(234, 179, 8, 0.1)', text: '#A16207', border: 'rgba(234, 179, 8, 0.3)' };
    }
  };

  if (!isMounted) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading Schedule Grid...
      </div>
    );
  }

  return (
    <>
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <button onClick={() => setWeekOffset(prev => prev - 1)} className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}>
          &larr; Previous Week
        </button>
        <span style={{ fontWeight: 'bold', color: 'var(--text-main)', textAlign: 'center', lineHeight: 1.4 }}>
          <span style={{ display: 'block', fontSize: '1rem' }}>
            {weekDays[0].dateStr} — {weekDays[13].dateStr}
          </span>
          <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 'normal', marginTop: '0.1rem' }}>
            {weekDays[0].dateObj.getFullYear() === weekDays[13].dateObj.getFullYear()
              ? weekDays[0].dateObj.getFullYear()
              : `${weekDays[0].dateObj.getFullYear()} — ${weekDays[13].dateObj.getFullYear()}`}
          </span>
        </span>
        <button onClick={() => setWeekOffset(prev => prev + 1)} className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}>
          Next Week &rarr;
        </button>
      </div>

      {/* Status Legends */}
      <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '1.25rem', padding: '0.6rem 0.85rem', backgroundColor: 'var(--bg-main)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', width: 'fit-content' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.78rem', color: 'var(--text-main)' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.3)', display: 'inline-block' }} />
          <span>Scheduled</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.78rem', color: 'var(--text-main)' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: 'rgba(120, 53, 15, 0.1)', border: '1px solid rgba(120, 53, 15, 0.3)', display: 'inline-block' }} />
          <span>Follow-up (Ongoing)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.78rem', color: 'var(--text-main)' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.3)', display: 'inline-block' }} />
          <span>Finished (Pending Lock)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.78rem', color: 'var(--text-main)' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'inline-block' }} />
          <span>Completed (Locked)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.78rem', color: 'var(--text-main)' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', display: 'inline-block' }} />
          <span>Cancelled</span>
        </div>
      </div>

      <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '480px', paddingBottom: '1rem' }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0', minWidth: 'max-content', fontSize: '0.8125rem' }}>
        
        {/* HEADER ROW */}
        <thead>
          <tr>
            <th style={{ ...headerStyle, width: '50px', borderTopLeftRadius: 'var(--radius-md)', left: 0, zIndex: 20 }}></th>
            <th style={{ ...headerStyle, width: '30px', left: '50px', zIndex: 20 }}></th>
            {engineers.map((eng, idx) => (
              <th 
                key={eng.id} 
                style={{ 
                  ...headerStyle, 
                  backgroundColor: '#0f172a', 
                  color: '#fff', 
                  width: '95px',
                  minWidth: '95px',
                  maxWidth: '95px',
                  fontSize: '0.6875rem',
                  padding: '0.375rem 0.5rem',
                  borderTopRightRadius: idx === engineers.length - 1 ? 'var(--radius-md)' : '0'
                }}
              >
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {eng.nickname ? eng.nickname.toUpperCase() : eng.full_name.toUpperCase()}
                </div>
              </th>
            ))}
          </tr>
        </thead>

        {/* BODY ROWS */}
        <tbody>
          {weekDays.map((day, index) => {
            const dateKey = getLocalYYYYMMDD(day.dateObj);
            const amData = gridData[dateKey]?.AM;
            const pmData = gridData[dateKey]?.PM;
            
            // Morning (AM) is bright/white, Afternoon (PM) has a subtle shaded background
            const rowBgColor = day.isWeekend ? 'rgba(234, 88, 12, 0.05)' : 'var(--bg-surface)'; 
            const pmBgColor = day.isWeekend ? 'rgba(234, 88, 12, 0.1)' : 'rgba(15, 23, 42, 0.04)';

            return (
              <React.Fragment key={dateKey}>
                {/* AM ROW */}
                <tr style={{ backgroundColor: rowBgColor, transition: 'background-color 0.2s' }}>
                  <td style={{ ...cellStyle, borderTop: '2px solid var(--border-color)', position: 'sticky', left: 0, backgroundColor: rowBgColor, zIndex: 5, minWidth: '50px', width: '50px', padding: '0.25rem 0.25rem' }}>
                    <div style={{ fontWeight: '600', color: 'var(--text-main)', fontSize: '0.72rem', lineHeight: 1.2 }}>{day.dateStr}</div>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', lineHeight: 1.2 }}>{day.dayName.substring(0, 3)}</div>
                  </td>
                  <td style={{ ...cellStyle, borderTop: '2px solid var(--border-color)', fontWeight: 'bold', color: 'var(--primary)', position: 'sticky', left: '50px', backgroundColor: rowBgColor, zIndex: 5, fontSize: '0.75rem', width: '30px' }}>AM</td>
                  
                  {engineers.map(eng => {
                    const engJobs = amData?.[eng.id] || [];
                    return (
                      <td 
                        key={`am-${eng.id}`} 
                        onClick={(e) => {
                          const target = e.target as HTMLElement;
                          if (target.closest('a') || target.closest('.job-card')) return;
                          handleCellClick(day.dateObj, eng.id, false);
                        }}
                        style={{ ...cellStyle, borderTop: '2px solid var(--border-color)', textAlign: 'center', cursor: 'pointer' }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.25rem' }}>
                          {engJobs.map((j, i) => {
                            const colors = getJobColor(j.status);
                            const cardContent = (
                              <div className="job-card" style={{
                                ...jobCardStyle,
                                backgroundColor: colors.bg,
                                color: colors.text,
                                borderColor: colors.border
                              }}>
                                {j.contractor?.name || 'No Contractor'}
                              </div>
                            );

                            if (j.status === 'scheduled') {
                              return (
                                <EditJobModal 
                                  key={j.id} 
                                  job={j} 
                                  clients={clients} 
                                  contractors={contractors} 
                                  engineers={engineers} 
                                  triggerElement={cardContent} 
                                />
                              );
                            }

                            return (
                              <Link href={`/admin/jobs/${j.id}`} key={j.id} style={{ textDecoration: 'none', display: 'block' }}>
                                {cardContent}
                              </Link>
                            );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* PM ROW */}
                <tr style={{ backgroundColor: pmBgColor, transition: 'background-color 0.2s' }}>
                  <td style={{ ...cellStyle, borderTop: '2px dotted var(--border-color)', position: 'sticky', left: 0, backgroundColor: pmBgColor, zIndex: 5, minWidth: '50px', width: '50px', padding: '0.25rem 0.25rem' }}>
                    <div style={{ color: 'transparent', fontSize: '0.72rem', lineHeight: 1.2 }}>{day.dateStr}</div>
                    <div style={{ fontSize: '0.6rem', color: 'transparent', lineHeight: 1.2 }}>{day.dayName.substring(0, 3)}</div>
                  </td>
                  <td style={{ ...cellStyle, borderTop: '2px dotted var(--border-color)', fontWeight: 'bold', color: 'var(--secondary)', position: 'sticky', left: '50px', backgroundColor: pmBgColor, zIndex: 5, fontSize: '0.75rem', width: '30px' }}>PM</td>
                  
                  {engineers.map(eng => {
                    const engJobs = pmData?.[eng.id] || [];
                    return (
                      <td 
                        key={`pm-${eng.id}`} 
                        onClick={(e) => {
                          const target = e.target as HTMLElement;
                          if (target.closest('a') || target.closest('.job-card')) return;
                          handleCellClick(day.dateObj, eng.id, true);
                        }}
                        style={{ ...cellStyle, borderTop: '2px dotted var(--border-color)', textAlign: 'center', cursor: 'pointer' }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.25rem' }}>
                          {engJobs.map((j, i) => {
                            const colors = getJobColor(j.status);
                            const cardContent = (
                              <div className="job-card" style={{
                                ...jobCardStyle,
                                backgroundColor: colors.bg,
                                color: colors.text,
                                borderColor: colors.border
                              }}>
                                {j.contractor?.name || 'No Contractor'}
                              </div>
                            );

                            if (j.status === 'scheduled') {
                              return (
                                <EditJobModal 
                                  key={j.id} 
                                  job={j} 
                                  clients={clients} 
                                  contractors={contractors} 
                                  engineers={engineers} 
                                  triggerElement={cardContent} 
                                />
                              );
                            }

                            return (
                              <Link href={`/admin/jobs/${j.id}`} key={j.id} style={{ textDecoration: 'none', display: 'block' }}>
                                {cardContent}
                              </Link>
                            );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
          </table>
        </div>
      </div>

      {selectedSlot && (
        <QuickAddJobModal 
          contractors={contractors} 
          engineers={engineers} 
          defaultTime={selectedSlot.dateStr} 
          defaultEngineerId={selectedSlot.engineerId} 
          onClose={() => setSelectedSlot(null)} 
        />
      )}

    </>
  );
}

// Inline Styles
const headerStyle: React.CSSProperties = {
  border: '1px solid var(--border-color)',
  borderBottom: 'none',
  padding: '0.5rem 0.5rem',
  textAlign: 'center',
  fontWeight: '600',
  position: 'sticky',
  top: 0,
  zIndex: 10,
  backgroundColor: 'var(--bg-card)',
  color: 'var(--text-main)',
  boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
};

const cellStyle: React.CSSProperties = {
  borderLeft: '1px solid var(--border-color)',
  borderRight: '1px solid var(--border-color)',
  padding: '0.25rem',
  height: '34px',
  verticalAlign: 'middle',
};

const jobCardStyle: React.CSSProperties = {
  textDecoration: 'none',
  backgroundColor: 'var(--bg-card)',
  color: 'var(--primary)',
  padding: '0.5rem 0.75rem',
  borderRadius: 'var(--radius-md)',
  fontSize: '0.75rem',
  fontWeight: '600',
  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  border: '1px solid var(--border-color)',
  display: 'block',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  transition: 'transform 0.1s, box-shadow 0.1s',
};
