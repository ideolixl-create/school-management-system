'use client'

/* ============================================================================
   THE TRUSTWORTHY SCHOOLS — REPORT CARD COMPONENT
   ============================================================================ */

import { useEffect, useRef } from 'react'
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

function gradeFromTotal(total: number) {
  if (total >= 70) return { grade: 'A1', badge: 'bg-emerald-600 text-white' }
  if (total >= 65) return { grade: 'B2', badge: 'bg-emerald-600 text-white' }
  if (total >= 60) return { grade: 'B3', badge: 'bg-emerald-500 text-white' }
  if (total >= 55) return { grade: 'C4', badge: 'bg-blue-600 text-white' }
  if (total >= 50) return { grade: 'C5', badge: 'bg-blue-500 text-white' }
  if (total >= 45) return { grade: 'C6', badge: 'bg-blue-400 text-white' }
  if (total >= 40) return { grade: 'D7', badge: 'bg-amber-500 text-white' }
  if (total >= 35) return { grade: 'E8', badge: 'bg-amber-600 text-white' }
  return { grade: 'F9', badge: 'bg-red-600 text-white' }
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
  if (avgPercentage >= 70)
    return '"An excellent result; keep soaring high and do not relent in your efforts next term."'
  if (avgPercentage >= 50)
    return '"A good result. With more focus and consistency, you have the potential to achieve even higher."'
  return '"This result falls below your capability. More commitment, regular revision, and class participation are required next term."'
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
    behavioural: beh
      ? {
          affective: beh.affective || {},
          psychomotor: beh.psychomotor || {},
          teacher_comment: beh.teacher_comment || null,
        }
      : null,
    attendanceSummary: summary
      ? { days_present: summary.days_present, total_days: summary.total_days, remark: summary.remark || null }
      : null,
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
  const rootRef = useRef<HTMLDivElement>(null)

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
        badge: g.badge,
        remark: remarkFromTotal(total),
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
    const r = data.attendanceRows
    if (r.length === 0) return '—'
    const present = r.filter((x) => x.status === 'Present').length
    const late = r.filter((x) => x.status === 'Late').length
    const pct = Math.round(((present + late) / r.length) * 100)
    return `${present + late} / ${r.length} (${pct}%)`
  })()

  const principalRemark = getPrincipalRemark(avg)

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              @page { size: A4 portrait; margin: 0; }
              body { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .rc-a4 { 
                width: 210mm !important; 
                height: 297mm !important; 
                padding: 8mm !important; 
                margin: 0 !important;
                box-sizing: border-box !important;
                page-break-after: avoid; 
                page-break-inside: avoid;
              }
              .rc-block { break-inside: avoid; page-break-inside: avoid; }
            }
          `,
        }}
      />

      <div
        ref={rootRef}
        /* The min-h and flex-col ensure it fills exactly 297mm on screen and in print */
        className="rc-a4 w-full max-w-[210mm] mx-auto bg-white p-3 sm:p-8 text-gray-900 relative overflow-hidden flex flex-col min-h-[297mm] sm:shadow-lg sm:rounded-xl print:shadow-none print:rounded-none print:min-h-[297mm] print:h-[297mm]"
        style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
      >
        {/* WATERMARK */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden z-0" aria-hidden="true">
          <img
            src={SCHOOL.logo}
            alt=""
            crossOrigin="anonymous"
            draggable={false}
            style={{ width: '55%', opacity: 0.05 }}
          />
        </div>

        <div className="relative z-10 flex flex-col h-full flex-1">
          {/* ==================== HEADER ==================== */}
          <div className="rc-block pb-2 border-b-2 border-[#4A2E1B] flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
            <img
              src={SCHOOL.logo}
              alt="Logo"
              crossOrigin="anonymous"
              className="w-14 h-14 sm:w-24 sm:h-24 object-contain shrink-0"
            />
            <div className="text-center flex-1 min-w-0">
              <h1 className="text-base sm:text-2xl font-black text-[#4A2E1B] tracking-tight uppercase leading-tight mb-1">
                {SCHOOL.name}
              </h1>
              <p className="text-[9px] sm:text-sm font-bold text-gray-800 mb-0.5">{SCHOOL.address}</p>
              <p className="text-[8px] sm:text-xs font-bold text-gray-700">
                {SCHOOL.phones.join(' · ')}
                <br />
                {SCHOOL.email} · {SCHOOL.website}
              </p>
            </div>
            <Passport student={student} variant="desktop" />
          </div>

          {/* ==================== TERM TITLE ==================== */}
          <div className="rc-block text-center py-1.5 sm:py-2">
            <h2 className="text-[11px] sm:text-base font-black text-[#4A2E1B] uppercase tracking-wide">
              {term} Report Card
            </h2>
            <p className="text-[8px] sm:text-[11px] text-gray-500">Academic Session: {session}</p>
          </div>

          {/* ==================== STUDENT INFO ==================== */}
          <div className="rc-block grid grid-cols-2 gap-x-4 gap-y-0.5 sm:gap-y-1 py-1.5 border-y border-slate-200 text-[9px] sm:text-xs">
            <InfoRow label="Name" value={student.full_name} />
            <InfoRow label="Admission No." value={student.admission_number} />
            <InfoRow label="Class" value={className} />
            <InfoRow label="Age" value={String(ageFromDob(student.date_of_birth) ?? '—')} />
            <InfoRow label="Gender" value={student.gender || '—'} />
            <InfoRow label="Attendance" value={attDisplay} />
          </div>

          {/* ==================== TABLE ==================== */}
          <div className="rc-block mt-1.5 sm:mt-2">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[8px] sm:text-xs border border-slate-300">
                <thead className="bg-[#4A2E1B] text-white">
                  <tr>
                    <th className="p-0.5 sm:p-1.5 border border-slate-300 text-left">Subject</th>
                    <th className="p-0.5 sm:p-1.5 border border-slate-300 text-center w-10 sm:w-16">CA (40)</th>
                    <th className="p-0.5 sm:p-1.5 border border-slate-300 text-center w-10 sm:w-16">Exam (60)</th>
                    <th className="p-0.5 sm:p-1.5 border border-slate-300 text-center w-10 sm:w-16">Total</th>
                    <th className="p-0.5 sm:p-1.5 border border-slate-300 text-center w-10 sm:w-16">Grade</th>
                    <th className="p-0.5 sm:p-1.5 border border-slate-300 text-center w-14 sm:w-24">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.subject_id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 font-semibold text-[#4A2E1B]">{r.subject_name}</td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 text-center">{r.ca}</td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 text-center">{r.exam}</td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 text-center font-bold">{r.total}</td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 text-center">
                        <span className={`inline-block px-1 py-0.5 rounded sm:px-1.5 text-[7px] sm:text-[10px] font-black ${r.badge}`}>
                          {r.grade}
                        </span>
                      </td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 text-center font-bold text-gray-700">{r.remark}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-2 text-center text-gray-400 italic text-[10px]">
                        No scores recorded for this term.
                      </td>
                    </tr>
                  )}
                </tbody>
                {rows.length > 0 && (
                  <tfoot className="bg-slate-100">
                    <tr>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 font-bold">TOTAL</td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300" colSpan={2}></td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 text-center font-black text-pink-700">{sum}</td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300" colSpan={2}></td>
                    </tr>
                    <tr>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 font-bold">AVERAGE</td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300" colSpan={2}></td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300 text-center font-bold text-emerald-700">
                        {avgStr}%
                      </td>
                      <td className="p-0.5 sm:p-1.5 border border-slate-300" colSpan={2}></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* ==================== BEHAVIOURAL ==================== */}
          {behavioural && (
            <div className="rc-block mt-1.5 sm:mt-3 grid grid-cols-2 gap-2 sm:gap-3">
              <div>
                <h3 className="text-[8px] sm:text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-0.5 border-b border-slate-200 pb-0.5">
                  Affective Traits
                </h3>
                <table className="w-full text-[7px] sm:text-[10px]">
                  <tbody>
                    {AFFECTIVE_TRAITS.map((t) => (
                      <tr key={t.key} className="border-b border-slate-100">
                        <td className="py-0 text-gray-700">{t.label}</td>
                        <td className="py-0 text-right font-bold text-[#4A2E1B]">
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
                <h3 className="text-[8px] sm:text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-0.5 border-b border-slate-200 pb-0.5">
                  Psychomotor Skills
                </h3>
                <table className="w-full text-[7px] sm:text-[10px]">
                  <tbody>
                    {PSYCHOMOTOR_SKILLS.map((t) => (
                      <tr key={t.key} className="border-b border-slate-100">
                        <td className="py-0 text-gray-700">{t.label}</td>
                        <td className="py-0 text-right font-bold text-[#4A2E1B]">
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
          <div className="rc-block mt-1.5 sm:mt-3 space-y-1 sm:space-y-2">
            {behavioural?.teacher_comment && (
              <div>
                <h3 className="text-[8px] sm:text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-0.5 border-b border-slate-200 pb-0.5">
                  Class Teacher's Comment
                </h3>
                <p className="text-[7px] sm:text-[10px] italic text-gray-700 bg-slate-50 border border-slate-200 rounded p-1 sm:p-2">
                  "{behavioural.teacher_comment}"
                </p>
              </div>
            )}
            <div>
              <h3 className="text-[8px] sm:text-[11px] font-black uppercase tracking-wider text-[#4A2E1B] mb-0.5 border-b border-slate-200 pb-0.5">
                Principal's Remark
              </h3>
              <p className="text-[7px] sm:text-[10px] italic text-gray-700 bg-slate-50 border border-slate-200 rounded p-1 sm:p-2">
                {principalRemark}
              </p>
            </div>
          </div>

          {/* ==================== FOOTER ==================== */}
          <div className="rc-block mt-auto pt-2 sm:pt-4">
            <div className="pt-1 sm:pt-4 border-t-2 border-dashed border-slate-300">
              <div className="flex items-end justify-between px-2 sm:px-12">
                <div className="text-center w-32 sm:w-56 pb-1 sm:pb-2">
                  <p className="text-[9px] sm:text-sm font-black text-gray-900 border-b border-black pb-0.5 mb-0.5">
                    {PROPRIETOR_NAME}
                  </p>
                  <p className="text-[7px] sm:text-xs font-bold text-[#4A2E1B] uppercase tracking-wider">Proprietress</p>
                </div>
                <div className="relative w-12 h-12 sm:w-28 sm:h-28 flex items-center justify-center shrink-0">
                  <img
                    src={SCHOOL_STAMP_URL}
                    alt="School Stamp"
                    crossOrigin="anonymous"
                    className="absolute inset-0 w-full h-full object-contain"
                    onError={(e) => {
                      ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                    }}
                  />
                  <img
                    src={PROPRIETOR_SIGNATURE_URL}
                    alt="Signature"
                    crossOrigin="anonymous"
                    className="relative z-10 max-h-8 sm:max-h-16 max-w-[50px] sm:max-w-[100px] object-contain"
                    onError={(e) => {
                      ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                    }}
                  />
                </div>
              </div>
            </div>

            <p className="text-[7px] sm:text-[9px] text-center text-gray-400 mt-1 sm:mt-2 italic">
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
    <div className="flex justify-between gap-1.5 border-b border-slate-100 sm:border-none pb-0.5 sm:pb-0">
      <span className="text-gray-500">{label}:</span>
      <span className="font-bold text-[#4A2E1B] text-right truncate">{value}</span>
    </div>
  )
}

function Passport({ student, variant }: { student: ReportStudent; variant: 'mobile' | 'desktop' }) {
  const dims = variant === 'desktop' ? 'w-12 h-14 sm:w-20 sm:h-24' : 'w-10 h-12'
  if (student.passport_url) {
    return (
      <img
        src={student.passport_url}
        alt={student.full_name}
        crossOrigin="anonymous"
        className={`${dims} rounded-md object-cover ring-2 ring-[#4A2E1B]/30 bg-slate-100 shadow-sm shrink-0`}
      />
    )
  }
  return (
    <div
      className={`${dims} rounded-md ring-2 ring-[#4A2E1B]/30 bg-slate-50 flex flex-col items-center justify-center text-gray-400 text-[6px] sm:text-[8px] font-bold text-center shrink-0`}
    >
      <span className="text-xs sm:text-base">👤</span>PHOTO
    </div>
  )
}
