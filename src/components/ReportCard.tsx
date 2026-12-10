'use client'

/* ============================================================================
   THE TRUSTWORTHY SCHOOLS — REPORT CARD COMPONENT
   v5.2 — Bulletproof A4 Print, Improved Mobile View, Accessible Grade Badges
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
  { key: 'cooperation', label: 'Cooperation' },
  { key: 'attentiveness', label: 'Attentiveness' },
]

const PSYCHOMOTOR_SKILLS = [
  { key: 'handwriting', label: 'Handwriting' },
  { key: 'verbal_fluency', label: 'Verbal Fluency' },
  { key: 'sports_games', label: 'Sports' },
  { key: 'handling_tools', label: 'Handling Tools' },
]

const RATING_LABELS: Record<number, string> = {
  5: 'Excellent',
  4: 'Very Good',
  3: 'Good',
  2: 'Fair',
  1: 'Poor',
}

function gradeFromTotal(total: number): {
  grade: string
  tone: string
  badge: string
} {
  if (total >= 70) return { grade: 'A1', tone: 'text-emerald-700', badge: 'bg-emerald-600 text-white' }
  if (total >= 65) return { grade: 'B2', tone: 'text-emerald-700', badge: 'bg-emerald-600 text-white' }
  if (total >= 60) return { grade: 'B3', tone: 'text-emerald-700', badge: 'bg-emerald-500 text-white' }
  if (total >= 55) return { grade: 'C4', tone: 'text-blue-700', badge: 'bg-blue-600 text-white' }
  if (total >= 50) return { grade: 'C5', tone: 'text-blue-700', badge: 'bg-blue-500 text-white' }
  if (total >= 45) return { grade: 'C6', tone: 'text-blue-700', badge: 'bg-blue-400 text-white' }
  if (total >= 40) return { grade: 'D7', tone: 'text-amber-700', badge: 'bg-amber-500 text-white' }
  if (total >= 35) return { grade: 'E8', tone: 'text-amber-700', badge: 'bg-amber-600 text-white' }
  return { grade: 'F9', tone: 'text-red-700', badge: 'bg-red-600 text-white' }
}

function remarkFromTotal(total: number): string {
  if (total >= 70) return 'Excellent'
  if (total >= 60) return 'Very Good'
  if (total >= 50) return 'Good'
  if (total >= 40) return 'Fair'
  return 'Poor'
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
    classRanks: {},
    overallRank: null,
    totalStudentsInClass: classmates.length,
  }
}

/* ============================================================================
   COMPONENT
   ============================================================================ */

export default function ReportCard({ data }: { data: ReportCardData }) {
  const { student, className, term, session, subjects, scores, behavioural } = data

  const subjectById = Object.fromEntries(subjects.map((s) => [s.id, s.name]))

  const rows = scores
    .map((sc) => {
      const total = (sc.test_score || 0) + (sc.exam_score || 0)
      const g = gradeFromTotal(total)
      const rem = remarkFromTotal(total)
      return {
        subject_id: sc.subject_id,
        subject_name: subjectById[sc.subject_id] || '—',
        ca: sc.test_score ?? 0,
        exam: sc.exam_score ?? 0,
        total,
        grade: g.grade,
        tone: g.tone,
        badge: g.badge,
        remark: rem,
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

  const watermarkStyle = {
    backgroundImage: `url('${SCHOOL.logo}')`,
    backgroundSize: '50%',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    opacity: 0.05,
    WebkitPrintColorAdjust: 'exact',
    printColorAdjust: 'exact',
  } as React.CSSProperties

  return (
    <>
      {/* ==================== PRINT CSS ==================== */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            /* Base A4 sheet sizing (also used for on-screen PDF preview) */
            .print-wrapper {
              width: 210mm;
              min-height: 297mm;
              margin: 0 auto;
              background: #fff;
            }
            @media screen {
              .print-wrapper {
                box-shadow: 0 10px 30px rgba(15, 23, 42, 0.12);
                border-radius: 12px;
              }
            }
            @media print {
              @page { size: A4 portrait; margin: 0; }
              html, body {
                margin: 0 !important;
                padding: 0 !important;
                background: #fff !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              /* Hide everything except the report card, without breaking layout */
              body * { visibility: hidden; }
              .print-wrapper, .print-wrapper * { visibility: visible; }
              .print-wrapper {
                position: absolute;
                left: 0;
                top: 0;
                width: 210mm;
                min-height: 297mm;
                margin: 0;
                box-shadow: none !important;
                border-radius: 0 !important;
                border: none !important;
                padding: 12mm 10mm !important;
              }
              .no-print { display: none !important; }
              .report-card-root { overflow: visible !important; }
            }
          `,
        }}
      />

      <div className="print-wrapper report-card-root relative bg-white p-4 sm:p-8 print:p-0 overflow-hidden">
        {/* WATERMARK */}
        <div className="absolute inset-0 pointer-events-none z-0" style={watermarkStyle} />

        <div className="relative z-10 flex flex-col min-h-full">
          {/* ==================== HEADER ==================== */}
          <div className="pb-3 border-b-2 border-[#4A2E1B]">
            {/* MOBILE HEADER */}
            <div className="flex sm:hidden items-center justify-between gap-3 mb-2">
              <img src={SCHOOL.logo} alt="Logo" className="w-14 h-14 object-contain shrink-0" />
              {student.passport_url ? (
                <img
                  src={student.passport_url}
                  alt={student.full_name}
                  className="w-14 h-16 rounded-md object-cover ring-2 ring-[#4A2E1B]/30 bg-slate-100 shadow-sm shrink-0"
                />
              ) : (
                <div className="w-14 h-16 rounded-md ring-2 ring-[#4A2E1B]/30 bg-slate-50 flex flex-col items-center justify-center text-gray-400 text-[8px] font-bold text-center shrink-0">
                  <span className="text-base">👤</span>PHOTO
                </div>
              )}
            </div>

            {/* DESKTOP HEADER */}
            <div className="hidden sm:flex items-center justify-between gap-4">
              <div className="shrink-0">
                <img src={SCHOOL.logo} alt="Logo" className="w-20 h-20 sm:w-24 sm:h-24 object-contain" />
              </div>
              <div className="text-center flex-1">
                <h1 className="text-xl sm:text-2xl font-black text-[#4A2E1B] tracking-tight uppercase leading-tight mb-1">
                  {SCHOOL.name}
                </h1>
                <p className="text-xs sm:text-sm font-bold text-gray-800 mb-1">{SCHOOL.address}</p>
                <p className="text-[11px] sm:text-xs font-bold text-gray-700">
                  {SCHOOL.phones.join(' · ')}<br />
                  {SCHOOL.email} · {SCHOOL.website}
                </p>
              </div>
              <div className="shrink-0">
                {student.passport_url ? (
                  <img
                    src={student.passport_url}
                    alt={student.full_name}
                    className="w-20 h-24 sm:w-24 sm:h-28 rounded-md object-cover ring-2 ring-[#4A2E1B]/30 bg-slate-100 shadow-sm"
                  />
                ) : (
                  <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-md ring-2 ring-[#4A2E1B]/30 bg-slate-50 flex flex-col items-center justify-center text-gray-400 text-[9px] font-bold text-center px-1">
                    <span className="text-lg mb-1">👤</span>PASSPORT
                  </div>
                )}
              </div>
            </div>

            {/* MOBILE SCHOOL NAME */}
            <div className="sm:hidden text-center">
              <h1 className="text-base font-black text-[#4A2E1B] tracking-tight uppercase leading-tight mb-1">
                {SCHOOL.name}
              </h1>
              <p className="text-[10px] font-semibold text-gray-800 leading-snug mb-1">{SCHOOL.address}</p>
              <p className="text-[10px] font-bold text-gray-700 leading-snug">
                {SCHOOL.phones[0]} · {SCHOOL.email}
              </p>
            </div>
          </div>

          {/* ==================== TERM TITLE ==================== */}
          <div className="text-center py-2">
            <h2 className="text-sm sm:text-base font-black text-[#4A2E1B] uppercase tracking-wide">
              {term} Report Card
            </h2>
            <p className="text-[10px] sm:text-[11px] text-gray-500">Academic Session: {session}</p>
          </div>

          {/* ==================== STUDENT INFO ==================== */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 sm:gap-2 py-2 border-y border-slate-200 text-xs">
            <InfoRow label="Name" value={student.full_name} />
            <InfoRow label="Admission No." value={student.admission_number} />
            <InfoRow label="Class" value={className} />
            <InfoRow label="Age" value={String(ageFromDob(student.date_of_birth) ?? '—')} />
            <InfoRow label="Gender" value={student.gender || '—'} />
            <InfoRow label="Attendance" value={attDisplay} />
          </div>

          {/* ==================== DESKTOP TABLE ==================== */}
          <div className="mt-3 hidden sm:block">
            <table className="w-full text-left text-xs border border-slate-300">
              <thead className="bg-[#4A2E1B] text-white">
                <tr>
                  <th className="p-1.5 border border-slate-300 text-left">Subject</th>
                  <th className="p-1.5 border border-slate-300 text-center w-16">CA (40)</th>
                  <th className="p-1.5 border border-slate-300 text-center w-16">Exam (60)</th>
                  <th className="p-1.5 border border-slate-300 text-center w-16">Total</th>
                  <th className="p-1.5 border border-slate-300 text-center w-16">Grade</th>
                  <th className="p-1.5 border border-slate-300 text-center w-24">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.subject_id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="p-1.5 border border-slate-300 font-semibold text-[#4A2E1B]">
                      {r.subject_name}
                    </td>
                    <td className="p-1.5 border border-slate-300 text-center">{r.ca}</td>
                    <td className="p-1.5 border border-slate-300 text-center">{r.exam}</td>
                    <td className="p-1.5 border border-slate-300 text-center font-bold">{r.total}</td>
                    <td className="p-1.5 border border-slate-300 text-center">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-black ${r.badge}`}>
                        {r.grade}
                      </span>
                    </td>
                    <td className="p-1.5 border border-slate-300 text-center font-bold text-gray-700">
                      {r.remark}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-gray-400 italic text-xs">
                      No scores recorded for this term.
                    </td>
                  </tr>
                )}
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
                </tfoot>
              )}
            </table>
          </div>

          {/* ==================== MOBILE CARDS (REDESIGNED) ==================== */}
          <div className="mt-3 sm:hidden space-y-3">
            {rows.length === 0 && (
              <p className="text-center text-gray-400 italic text-xs py-4">No scores recorded.</p>
            )}

            {rows.map((r) => (
              <div
                key={r.subject_id}
                className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden"
              >
                {/* Subject header with grade badge */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
                  <span className="font-bold text-[13px] text-[#4A2E1B] leading-tight">
                    {r.subject_name}
                  </span>
                  <span
                    className={`shrink-0 inline-flex items-center justify-center min-w-[34px] px-2 py-0.5 rounded-full text-[11px] font-black ${r.badge}`}
                  >
                    {r.grade}
                  </span>
                </div>

                {/* Score grid */}
                <div className="grid grid-cols-3 divide-x divide-slate-100">
                  <div className="px-2 py-2 text-center">
                    <span className="block text-[9px] uppercase tracking-wide text-gray-500 mb-0.5">CA (40)</span>
                    <span className="text-sm font-bold text-gray-800">{r.ca}</span>
                  </div>
                  <div className="px-2 py-2 text-center">
                    <span className="block text-[9px] uppercase tracking-wide text-gray-500 mb-0.5">Exam (60)</span>
                    <span className="text-sm font-bold text-gray-800">{r.exam}</span>
                  </div>
                  <div className="px-2 py-2 text-center">
                    <span className="block text-[9px] uppercase tracking-wide text-gray-500 mb-0.5">Total</span>
                    <span className="text-sm font-black text-[#4A2E1B]">{r.total}</span>
                  </div>
                </div>

                {/* Remark strip */}
                <div className="px-3 py-1.5 bg-slate-50/60 border-t border-slate-100">
                  <span className="text-[10px] text-gray-500">Remark: </span>
                  <span className="text-[11px] font-bold text-gray-700">{r.remark}</span>
                </div>
              </div>
            ))}

            {/* Summary card */}
            {rows.length > 0 && (
              <div className="rounded-xl border-2 border-[#4A2E1B] overflow-hidden bg-[#4A2E1B]/5">
                <div className="grid grid-cols-2 divide-x divide-[#4A2E1B]/20">
                  <div className="px-3 py-3 text-center">
                    <span className="block text-[9px] uppercase tracking-wider text-[#4A2E1B]/70 font-bold mb-1">
                      Total Score
                    </span>
                    <span className="text-lg font-black text-pink-700">{sum}</span>
                  </div>
                  <div className="px-3 py-3 text-center">
                    <span className="block text-[9px] uppercase tracking-wider text-[#4A2E1B]/70 font-bold mb-1">
                      Average
                    </span>
                    <span className="text-lg font-black text-emerald-700">{avgStr}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ==================== BEHAVIOURAL ==================== */}
          {behavioural && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <h3 className="text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-1 border-b border-slate-200 pb-0.5">
                  Affective Traits
                </h3>
                <table className="w-full text-[10px]">
                  <tbody>
                    {AFFECTIVE_TRAITS.map((t) => (
                      <tr key={t.key} className="border-b border-slate-100">
                        <td className="py-0.5 text-gray-700">{t.label}</td>
                        <td className="py-0.5 text-right font-bold text-[#4A2E1B]">
                          {behavioural.affective?.[t.key] ?? '—'}
                          {behavioural.affective?.[t.key] ? (
                            <span className="text-gray-400 font-normal ml-1">
                              ({RATING_LABELS[behavioural.affective[t.key]]})
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <h3 className="text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-1 border-b border-slate-200 pb-0.5">
                  Psychomotor Skills
                </h3>
                <table className="w-full text-[10px]">
                  <tbody>
                    {PSYCHOMOTOR_SKILLS.map((t) => (
                      <tr key={t.key} className="border-b border-slate-100">
                        <td className="py-0.5 text-gray-700">{t.label}</td>
                        <td className="py-0.5 text-right font-bold text-[#4A2E1B]">
                          {behavioural.psychomotor?.[t.key] ?? '—'}
                          {behavioural.psychomotor?.[t.key] ? (
                            <span className="text-gray-400 font-normal ml-1">
                              ({RATING_LABELS[behavioural.psychomotor[t.key]]})
                            </span>
                          ) : null}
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
                <h3 className="text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-1 border-b border-slate-200 pb-0.5">
                  Class Teacher's Comment
                </h3>
                <p className="text-[10px] italic text-gray-700 bg-slate-50 border border-slate-200 rounded p-2">
                  "{behavioural.teacher_comment}"
                </p>
              </div>
            )}
            <div>
              <h3 className="text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-1 border-b border-slate-200 pb-0.5">
                Principal's Remark
              </h3>
              <p className="text-[10px] italic text-gray-700 bg-slate-50 border border-slate-200 rounded p-2">
                {principalRemark}
              </p>
            </div>
          </div>

          {/* ==================== FOOTER ==================== */}
          <div className="mt-auto pt-6">
            <div className="pt-4 border-t-2 border-dashed border-slate-300">
              <div className="hidden sm:flex items-end justify-between px-4 sm:px-12">
                <div className="text-center w-56 pb-2">
                  <p className="text-sm font-black text-gray-900 border-b border-black pb-1 mb-1">
                    {PROPRIETOR_NAME}
                  </p>
                  <p className="text-xs font-bold text-[#4A2E1B] uppercase tracking-wider">Proprietress</p>
                </div>
                <div className="relative w-28 h-28 flex items-center justify-center">
                  <img
                    src={SCHOOL_STAMP_URL}
                    alt="School Stamp"
                    className="stamp-img absolute inset-0 w-full h-full object-contain"
                    onError={(e) => {
                      ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                    }}
                  />
                  <img
                    src={PROPRIETOR_SIGNATURE_URL}
                    alt="Proprietor's Signature"
                    className="signature-img relative z-10 max-h-16 max-w-[100px] object-contain"
                    onError={(e) => {
                      ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                    }}
                  />
                </div>
              </div>

              <div className="sm:hidden flex flex-col items-center gap-3">
                <div className="text-center w-48">
                  <p className="text-xs font-black text-gray-900 border-b border-black pb-1 mb-1">
                    {PROPRIETOR_NAME}
                  </p>
                  <p className="text-[10px] font-bold text-[#4A2E1B] uppercase tracking-wider">
                    Proprietress
                  </p>
                </div>
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <img
                    src={SCHOOL_STAMP_URL}
                    alt="School Stamp"
                    className="stamp-img absolute inset-0 w-full h-full object-contain"
                    onError={(e) => {
                      ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                    }}
                  />
                  <img
                    src={PROPRIETOR_SIGNATURE_URL}
                    alt="Proprietor's Signature"
                    className="signature-img relative z-10 max-h-12 max-w-[80px] object-contain"
                    onError={(e) => {
                      ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                    }}
                  />
                </div>
              </div>
            </div>

            <p className="text-[9px] text-center text-gray-400 mt-3 italic">
              Generated by The Trustworthy Schools Portal · {new Date().toLocaleDateString()}
            </p>
          </div>
        </div>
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
