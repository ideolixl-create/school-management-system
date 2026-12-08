'use client'

/* ============================================================================
   THE TRUSTWORTHY SCHOOLS — REPORT CARD COMPONENT
   v3 — Strict A4 Print, Card-based Mobile View, Single Page
   ============================================================================ */

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

/* ============================================================================
   CONFIG
   ============================================================================ */

const PROPRIETOR_NAME = 'M.B. Bello'
const PROPRIETOR_SIGNATURE_URL = '/proprietor-signature.png'
const SCHOOL_STAMP_URL = '/school-stamp.png'

export const SCHOOL = {
  name: 'The Trustworthy Schools',
  motto: 'Nurture for Piety',
  address: '1, CTCS Avenue, Coca Cola Junction, Unity Estate, Orimerunmu Mowe, Ogun State',
  phones: ['08037376160', '08037173526', '08156320986'],
  email: 'trustworthysch16@gmail.com',
  website: 'www.thetrustworthyschools.com',
  logo: 'https://raw.githubusercontent.com/ideolixlearninghub/Trustworthy_schoolsexam/main/The%20trustworthy%20school%20logo.jpg',
}

/* ============================================================================
   TYPES
   ============================================================================ */

export type ReportStudent = {
  id: string
  admission_number: string
  full_name: string
  class_id: string | null
  gender: 'Male' | 'Female' | null
  date_of_birth: string | null
  passport_url: string | null
}

export type ReportSubject = { id: string; name: string }

export type ReportScore = {
  id: string
  student_id: string
  subject_id: string
  test_score: number | null
  exam_score: number | null
  term: string
  session: string
}

export type ReportBehavioural = {
  affective: Record<string, number>
  psychomotor: Record<string, number>
  teacher_comment: string | null
}

export type ReportAttendanceSummary = {
  days_present: number
  total_days: number
  remark: string | null
}

export type ReportAttendanceRow = {
  status: 'Present' | 'Absent' | 'Late'
}

export type ReportCardData = {
  student: ReportStudent
  className: string
  term: string
  session: string
  subjects: ReportSubject[]
  scores: ReportScore[]
  behavioural: ReportBehavioural | null
  attendanceSummary: ReportAttendanceSummary | null
  attendanceRows: ReportAttendanceRow[]
  classRanks: Record<string, number>
  overallRank: number | null
  totalStudentsInClass: number
}

/* ============================================================================
   HELPERS
   ============================================================================ */

const AFFECTIVE_TRAITS = [
  { key: 'punctuality', label: 'Punctuality' },
  { key: 'neatness', label: 'Neatness' },
  { key: 'politeness', label: 'Politeness' },
  { key: 'honesty', label: 'Honesty' },
  { key: 'cooperation', label: 'Cooperation with Others' },
  { key: 'attentiveness', label: 'Attentiveness' },
  { key: 'obedience', label: 'Obedience' },
  { key: 'self_control', label: 'Self Control' },
  { key: 'leadership', label: 'Leadership' },
  { key: 'attitude_to_work', label: 'Attitude to Work' },
]

const PSYCHOMOTOR_SKILLS = [
  { key: 'handwriting', label: 'Handwriting' },
  { key: 'verbal_fluency', label: 'Verbal Fluency' },
  { key: 'sports_games', label: 'Sports & Games' },
  { key: 'drawing_painting', label: 'Drawing & Painting' },
  { key: 'handling_tools', label: 'Handling Tools' },
  { key: 'musical_skills', label: 'Musical Skills' },
]

const RATING_LABELS: Record<number, string> = {
  5: 'Excellent',
  4: 'Very Good',
  3: 'Good',
  2: 'Fair',
  1: 'Poor',
}

function gradeFromTotal(total: number): { grade: string; tone: string } {
  if (total >= 70) return { grade: 'A1', tone: 'text-emerald-700' }
  if (total >= 65) return { grade: 'B2', tone: 'text-emerald-700' }
  if (total >= 60) return { grade: 'B3', tone: 'text-emerald-700' }
  if (total >= 55) return { grade: 'C4', tone: 'text-blue-700' }
  if (total >= 50) return { grade: 'C5', tone: 'text-blue-700' }
  if (total >= 45) return { grade: 'C6', tone: 'text-blue-700' }
  if (total >= 40) return { grade: 'D7', tone: 'text-amber-700' }
  if (total >= 35) return { grade: 'E8', tone: 'text-amber-700' }
  return { grade: 'F9', tone: 'text-red-700' }
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

function ageFromDob(dob: string | null | undefined): number | null {
  if (!dob) return null
  const d = new Date(dob)
  if (isNaN(d.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--
  return age
}

function getPrincipalRemark(avgPercentage: number): string {
  if (avgPercentage >= 70) {
    return '"An excellent result; keep soaring high and do not relent in your efforts next term."'
  } else if (avgPercentage >= 50) {
    return '"A good result. With more focus and consistency, you have the potential to achieve even higher."'
  } else {
    return '"This result falls below your capability. More commitment, regular revision, and class participation are required next term."'
  }
}

/* ============================================================================
   DATA LOADER
   ============================================================================ */

export async function loadReportCardData(
  student: ReportStudent,
  term: string,
  session: string
): Promise<ReportCardData | null> {
  if (!student.class_id) return null

  const [clsRes, subjRes, scRes, behRes, attSumRes, attRowsRes, classmatesRes] = await Promise.all([
    supabase.from('classes').select('name').eq('id', student.class_id).maybeSingle(),
    supabase.from('subjects').select('*').order('name'),
    supabase.from('scores').select('*').eq('student_id', student.id).eq('term', term).eq('session', session),
    supabase.from('behavioural_ratings').select('*').eq('student_id', student.id).eq('term', term).eq('session', session).maybeSingle(),
    supabase.from('attendance_summary').select('*').eq('student_id', student.id).eq('term', term).eq('session', session).maybeSingle(),
    supabase.from('attendance').select('*').eq('student_id', student.id),
    supabase.from('students').select('id').eq('class_id', student.class_id),
  ])

  const classmates = (classmatesRes.data || []) as { id: string }[]
  const classmateIds = classmates.map((s) => s.id)

  let classRanks: Record<string, number> = {}
  let overallRank: number | null = null

  if (classmateIds.length > 0) {
    const { data: allScores } = await supabase
      .from('scores')
      .select('*')
      .in('student_id', classmateIds)
      .eq('term', term)
      .eq('session', session)

    const rows = (allScores || []) as (ReportScore & { class_id: string | null })[]
    const subjectIds = Array.from(new Set(rows.map((r) => r.subject_id)))

    subjectIds.forEach((sid) => {
      const ranked = rows
        .filter((r) => r.subject_id === sid)
        .map((r) => ({ student_id: r.student_id, total: (r.test_score || 0) + (r.exam_score || 0) }))
        .sort((a, b) => b.total - a.total)
      const idx = ranked.findIndex((r) => r.student_id === student.id)
      if (idx >= 0) classRanks[sid] = idx + 1
    })

    const totals = new Map<string, number>()
    rows.forEach((r) => {
      totals.set(r.student_id, (totals.get(r.student_id) || 0) + (r.test_score || 0) + (r.exam_score || 0))
    })
    const overallRanked = Array.from(totals.entries()).sort((a, b) => b[1] - a[1])
    const pos = overallRanked.findIndex(([id]) => id === student.id)
    if (pos >= 0) overallRank = pos + 1
  }

  const beh = behRes.data as any
  const summary = attSumRes.data as any

  return {
    student,
    className: (clsRes.data as any)?.name || '—',
    term,
    session,
    subjects: (subjRes.data || []) as ReportSubject[],
    scores: (scRes.data || []) as ReportScore[],
    behavioural: beh ? { affective: beh.affective || {}, psychomotor: beh.psychomotor || {}, teacher_comment: beh.teacher_comment || null } : null,
    attendanceSummary: summary ? { days_present: summary.days_present, total_days: summary.total_days, remark: summary.remark || null } : null,
    attendanceRows: (attRowsRes.data || []) as ReportAttendanceRow[],
    classRanks,
    overallRank,
    totalStudentsInClass: classmates.length,
  }
}

/* ============================================================================
   COMPONENT
   ============================================================================ */

export default function ReportCard({ 
  data, 
  showPosition = true 
}: { 
  data: ReportCardData
  showPosition?: boolean 
}) {
  const { student, className, term, session, subjects, scores, behavioural } = data

  const subjectById = Object.fromEntries(subjects.map((s) => [s.id, s.name]))

  const rows = scores
    .map((sc) => {
      const total = (sc.test_score || 0) + (sc.exam_score || 0)
      const g = gradeFromTotal(total)
      return {
        subject_id: sc.subject_id,
        subject_name: subjectById[sc.subject_id] || '—',
        ca: sc.test_score ?? 0,
        exam: sc.exam_score ?? 0,
        total,
        grade: g.grade,
        tone: g.tone,
        position: data.classRanks[sc.subject_id] ?? null,
      }
    })
    .sort((a, b) => a.subject_name.localeCompare(b.subject_name))

  const sum = rows.reduce((a, r) => a + r.total, 0)
  const avg = rows.length > 0 ? (sum / (rows.length * 100)) * 100 : 0
  const avgStr = avg.toFixed(2)

  const attDisplay = (() => {
    if (data.attendanceSummary) {
      const { days_present, total_days } = data.attendanceSummary
      const pct = total_days > 0 ? Math.round((days_present / total_days) * 100) : 0
      return `${days_present} / ${total_days} (${pct}%)`
    }
    const rows = data.attendanceRows
    if (rows.length === 0) return '—'
    const present = rows.filter((r) => r.status === 'Present').length
    const late = rows.filter((r) => r.status === 'Late').length
    const pct = Math.round(((present + late) / rows.length) * 100)
    return `${present + late} / ${rows.length} (${pct}%)`
  })()

  const principalRemark = getPrincipalRemark(avg)

  return (
    <>
      {/* STRICT A4 PRINT CSS */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              @page {
                size: A4 portrait;
                margin: 0mm;
              }
              body {
                margin: 0;
                padding: 0;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
                background: white !important;
              }
              .report-card-root {
                width: 210mm;
                min-height: 297mm;
                margin: 0 auto;
                padding: 10mm 12mm !important;
                box-shadow: none !important;
                border: none !important;
                border-radius: 0 !important;
                font-size: 11px !important;
              }
              .report-card-root h1 { font-size: 18px !important; }
              .report-card-root h2 { font-size: 14px !important; }
              .report-card-root h3 { font-size: 11px !important; }
              .report-card-root .text-xs { font-size: 10px !important; }
              .report-card-root .text-\[11px\] { font-size: 10px !important; }
              .report-card-root .text-\[10px\] { font-size: 9px !important; }
              .report-card-root table { font-size: 10px !important; }
              .report-card-root th, .report-card-root td { padding: 2px 4px !important; }
              
              /* Hide UI elements not needed in print */
              .no-print { display: none !important; }
            }
          `,
        }}
      />

      <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-200 p-4 sm:p-8 print:shadow-none print:ring-0 print:rounded-none report-card-root">

        {/* ==================== HEADER ==================== */}
        <div className="pb-3 border-b-2 border-[#4A2E1B]">
          {/* Mobile-only: logo + passport side-by-side */}
          <div className="flex sm:hidden items-center justify-between gap-3 mb-2">
            <img src={SCHOOL.logo} alt="Logo" className="w-14 h-14 object-contain shrink-0" />
            {student.passport_url ? (
              <img src={student.passport_url} alt={student.full_name} className="w-14 h-16 rounded-md object-cover ring-2 ring-[#4A2E1B]/30 bg-slate-100 shadow-sm shrink-0" />
            ) : (
              <div className="w-14 h-16 rounded-md ring-2 ring-[#4A2E1B]/30 bg-slate-50 flex flex-col items-center justify-center text-gray-400 text-[8px] font-bold text-center shrink-0">
                <span className="text-base">👤</span>PHOTO
              </div>
            )}
          </div>

          {/* Desktop: 3 columns */}
          <div className="hidden sm:flex items-center justify-between gap-4">
            <div className="shrink-0">
              <img src={SCHOOL.logo} alt="Logo" className="w-20 h-20 sm:w-24 sm:h-24 object-contain" />
            </div>
            <div className="text-center flex-1">
              <h1 className="text-xl sm:text-2xl font-black text-[#4A2E1B] tracking-tight uppercase leading-tight mb-1">{SCHOOL.name}</h1>
              <p className="text-xs sm:text-sm font-bold text-gray-800 mb-1">{SCHOOL.address}</p>
              <p className="text-[11px] sm:text-xs font-bold text-gray-700">
                {SCHOOL.phones.join(' · ')}<br />{SCHOOL.email} · {SCHOOL.website}
              </p>
            </div>
            <div className="shrink-0">
              {student.passport_url ? (
                <img src={student.passport_url} alt={student.full_name} className="w-20 h-24 sm:w-24 sm:h-28 rounded-md object-cover ring-2 ring-[#4A2E1B]/30 bg-slate-100 shadow-sm" />
              ) : (
                <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-md ring-2 ring-[#4A2E1B]/30 bg-slate-50 flex flex-col items-center justify-center text-gray-400 text-[9px] font-bold text-center px-1">
                  <span className="text-lg mb-1">👤</span>PASSPORT
                </div>
              )}
            </div>
          </div>

          {/* Mobile-only: school name */}
          <div className="sm:hidden text-center">
            <h1 className="text-base font-black text-[#4A2E1B] tracking-tight uppercase leading-tight mb-1">{SCHOOL.name}</h1>
            <p className="text-[10px] font-semibold text-gray-800 leading-snug mb-1">{SCHOOL.address}</p>
            <p className="text-[10px] font-bold text-gray-700 leading-snug">{SCHOOL.phones[0]} · {SCHOOL.email}</p>
          </div>
        </div>

        {/* TERM TITLE */}
        <div className="text-center py-2">
          <h2 className="text-sm sm:text-base font-black text-[#4A2E1B] uppercase tracking-wide">{term} Report Card</h2>
          <p className="text-[10px] sm:text-[11px] text-gray-500">Academic Session: {session}</p>
        </div>

        {/* ==================== STUDENT INFO ==================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 sm:gap-2 py-2 border-y border-slate-200 text-xs">
          <InfoRow label="Name" value={student.full_name} />
          <InfoRow label="Admission Number" value={student.admission_number} />
          <InfoRow label="Class" value={className} />
          <InfoRow label="Age" value={String(ageFromDob(student.date_of_birth) ?? '—')} />
          <InfoRow label="Gender" value={student.gender || '—'} />
          <InfoRow label="Attendance" value={attDisplay} />
        </div>

        {/* ==================== SUBJECTS TABLE (Desktop) ==================== */}
        <div className="mt-3 hidden sm:block">
          <table className="w-full text-left text-xs border border-slate-300">
            <thead className="bg-[#4A2E1B] text-white">
              <tr>
                <th className="p-1.5 border border-slate-300 text-left">Subject</th>
                <th className="p-1.5 border border-slate-300 text-center w-16">CA (40)</th>
                <th className="p-1.5 border border-slate-300 text-center w-16">Exam (60)</th>
                <th className="p-1.5 border border-slate-300 text-center w-16">Total</th>
                <th className="p-1.5 border border-slate-300 text-center w-16">Grade</th>
                <th className="p-1.5 border border-slate-300 text-center w-20">Position</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.subject_id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="p-1.5 border border-slate-300 font-semibold text-[#4A2E1B]">{r.subject_name}</td>
                  <td className="p-1.5 border border-slate-300 text-center">{r.ca}</td>
                  <td className="p-1.5 border border-slate-300 text-center">{r.exam}</td>
                  <td className="p-1.5 border border-slate-300 text-center font-bold">{r.total}</td>
                  <td className={`p-1.5 border border-slate-300 text-center font-bold ${r.tone}`}>{r.grade}</td>
                  <td className="p-1.5 border border-slate-300 text-center font-bold text-gray-700">
                    {r.position ? ordinal(r.position) : '—'}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="p-4 text-center text-gray-400 italic text-xs">No scores recorded for this term.</td></tr>}
            </tbody>
            {rows.length > 0 && (
              <tfoot className="bg-slate-100">
                <tr>
                  <td className="p-1.5 border border-slate-300 font-bold">TOTAL</td>
                  <td className="p-1.5 border border-slate-300" colSpan={2}></td>
                  <td className="p-1.5 border border-slate-300 text-center font-black text-pink-700">{sum}</td>
                  <td className="p-1.5 border border-slate-300" colSpan={2}></td>
                </tr>
                <tr>
                  <td className="p-1.5 border border-slate-300 font-bold">AVERAGE</td>
                  <td className="p-1.5 border border-slate-300" colSpan={2}></td>
                  <td className="p-1.5 border border-slate-300 text-center font-bold text-emerald-700">{avgStr}%</td>
                  <td className="p-1.5 border border-slate-300" colSpan={2}></td>
                </tr>
                {showPosition && data.overallRank && (
                  <tr>
                    <td className="p-1.5 border border-slate-300 font-bold">POSITION IN CLASS</td>
                    <td className="p-1.5 border border-slate-300 text-center font-bold text-[#4A2E1B]" colSpan={5}>
                      {ordinal(data.overallRank)} out of {data.totalStudentsInClass}
                    </td>
                  </tr>
                )}
              </tfoot>
            )}
          </table>
        </div>

        {/* ==================== SUBJECTS (Mobile Cards) ==================== */}
        <div className="mt-3 sm:hidden space-y-2">
          {rows.map((r) => (
            <div key={r.subject_id} className="border border-slate-300 rounded-lg p-2 bg-slate-50">
              <div className="flex justify-between items-center border-b border-slate-200 pb-1 mb-1">
                <span className="font-bold text-[11px] text-[#4A2E1B]">{r.subject_name}</span>
                <span className={`font-black text-xs ${r.tone}`}>{r.grade}</span>
              </div>
              <div className="grid grid-cols-4 gap-1 text-[10px] text-center">
                <div><span className="block text-gray-500 text-[8px] uppercase">CA</span>{r.ca}</div>
                <div><span className="block text-gray-500 text-[8px] uppercase">Exam</span>{r.exam}</div>
                <div><span className="block text-gray-500 text-[8px] uppercase">Total</span><span className="font-bold">{r.total}</span></div>
                <div><span className="block text-gray-500 text-[8px] uppercase">Pos</span>{r.position ? ordinal(r.position) : '—'}</div>
              </div>
            </div>
          ))}
          {rows.length === 0 && <p className="text-center text-gray-400 italic text-xs py-4">No scores recorded.</p>}
          
          {rows.length > 0 && (
            <div className="border-2 border-[#4A2E1B] rounded-lg p-2 bg-slate-100">
              <div className="grid grid-cols-2 gap-2 text-center text-[10px]">
                <div><span className="block text-gray-500 text-[8px] uppercase">Total Score</span><span className="font-black text-pink-700 text-xs">{sum}</span></div>
                <div><span className="block text-gray-500 text-[8px] uppercase">Average</span><span className="font-black text-emerald-700 text-xs">{avgStr}%</span></div>
              </div>
              {showPosition && data.overallRank && (
                <div className="mt-1 pt-1 border-t border-slate-300 text-center text-[10px]">
                  <span className="text-gray-500 uppercase text-[8px]">Position in Class: </span>
                  <span className="font-bold text-[#4A2E1B]">{ordinal(data.overallRank)} of {data.totalStudentsInClass}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ==================== BEHAVIOURAL ==================== */}
        {behavioural && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <h3 className="text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-1 border-b border-slate-200 pb-0.5">Affective Traits</h3>
              <table className="w-full text-[10px]">
                <tbody>
                  {AFFECTIVE_TRAITS.map((t) => (
                    <tr key={t.key} className="border-b border-slate-100">
                      <td className="py-0.5 text-gray-700">{t.label}</td>
                      <td className="py-0.5 text-right font-bold text-[#4A2E1B]">
                        {behavioural.affective?.[t.key] ?? '—'}
                        {behavioural.affective?.[t.key] ? <span className="text-gray-400 font-normal ml-1">({RATING_LABELS[behavioural.affective[t.key]]})</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3 className="text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-1 border-b border-slate-200 pb-0.5">Psychomotor Skills</h3>
              <table className="w-full text-[10px]">
                <tbody>
                  {PSYCHOMOTOR_SKILLS.map((t) => (
                    <tr key={t.key} className="border-b border-slate-100">
                      <td className="py-0.5 text-gray-700">{t.label}</td>
                      <td className="py-0.5 text-right font-bold text-[#4A2E1B]">
                        {behavioural.psychomotor?.[t.key] ?? '—'}
                        {behavioural.psychomotor?.[t.key] ? <span className="text-gray-400 font-normal ml-1">({RATING_LABELS[behavioural.psychomotor[t.key]]})</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== COMMENTS ==================== */}
        <div className="mt-3 space-y-2">
          {behavioural?.teacher_comment && (
            <div>
              <h3 className="text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-1 border-b border-slate-200 pb-0.5">Class Teacher's Comment</h3>
              <p className="text-[10px] italic text-gray-700 bg-slate-50 border border-slate-200 rounded p-2">"{behavioural.teacher_comment}"</p>
            </div>
          )}
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-1 border-b border-slate-200 pb-0.5">Principal's Remark</h3>
            <p className="text-[10px] italic text-gray-700 bg-slate-50 border border-slate-200 rounded p-2">{principalRemark}</p>
          </div>
        </div>

        {/* ==================== FOOTER ==================== */}
        <div className="mt-6 pt-4 border-t-2 border-dashed border-slate-300">
          {/* Desktop footer */}
          <div className="hidden sm:flex items-end justify-between px-4 sm:px-12">
            <div className="text-center w-56 pb-2">
              <p className="text-sm font-black text-gray-900 border-b border-black pb-1 mb-1">{PROPRIETOR_NAME}</p>
              <p className="text-xs font-bold text-[#4A2E1B] uppercase tracking-wider">Proprietress</p>
            </div>
            <div className="relative w-28 h-28 flex items-center justify-center">
              <img src={SCHOOL_STAMP_URL} alt="School Stamp" className="stamp-img absolute inset-0 w-full h-full object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
              <img src={PROPRIETOR_SIGNATURE_URL} alt="Proprietor's Signature" className="signature-img relative z-10 max-h-16 max-w-[100px] object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
            </div>
          </div>

          {/* Mobile footer */}
          <div className="sm:hidden flex flex-col items-center gap-3">
            <div className="text-center w-48">
              <p className="text-xs font-black text-gray-900 border-b border-black pb-1 mb-1">{PROPRIETOR_NAME}</p>
              <p className="text-[10px] font-bold text-[#4A2E1B] uppercase tracking-wider">Proprietress</p>
            </div>
            <div className="relative w-20 h-20 flex items-center justify-center">
              <img src={SCHOOL_STAMP_URL} alt="School Stamp" className="stamp-img absolute inset-0 w-full h-full object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
              <img src={PROPRIETOR_SIGNATURE_URL} alt="Proprietor's Signature" className="signature-img relative z-10 max-h-12 max-w-[80px] object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
            </div>
          </div>
        </div>

        <p className="text-[9px] text-center text-gray-400 mt-3 italic">Generated by The Trustworthy Schools Portal · {new Date().toLocaleDateString()}</p>
      </div>
    </>
  )
}

/* ============================================================================
   SMALL HELPERS
   ============================================================================ */

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-gray-500">{label}:</span>
      <span className="font-bold text-[#4A2E1B] text-right">{value}</span>
    </div>
  )
}