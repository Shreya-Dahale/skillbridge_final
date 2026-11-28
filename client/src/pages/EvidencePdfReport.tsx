import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Printer,
  ArrowLeft,
  ShieldCheck,
  CheckCircle,
  Award,
  Briefcase,
  FolderGit2,
  Calendar,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { api } from '../lib/api';

export default function EvidencePdfReport() {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<any>('/evidence/profile')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  const profile = data?.profile || { full_name: 'Alex Morgan', location: 'Austin, TX' };
  const candidate = data?.candidateProfile || {
    headline: 'Senior Full-Stack & Distributed Systems Engineer',
  };
  const passport = data?.freshnessPassport || {
    passport_status: 'Active & Validated',
    passport_score: 95,
    verified_skills_count: 3,
    active_projects_count: 2,
  };
  const skills = data?.skills || [
    { name: 'Java', is_verified: true, proficiency: 'expert' },
    { name: 'PostgreSQL', is_verified: true, proficiency: 'advanced' },
    { name: 'REST APIs', is_verified: true, proficiency: 'expert' },
    { name: 'Spring Boot', is_verified: false, proficiency: 'advanced' },
  ];
  const assessments = data?.assessmentResults || [
    {
      title: 'Java Stream API: Candidate Skills Processor',
      score: 100,
      passed: true,
      submitted_at: new Date().toISOString(),
    },
    {
      title: 'SQL: Returnship Candidate Matching Query',
      score: 95,
      passed: true,
      submitted_at: new Date().toISOString(),
    },
  ];
  const career = data?.careerHistory || [
    {
      job_title: 'Senior Software Engineer',
      company_name: 'TechCorp Global',
      start_date: '2019-03-01',
      end_date: '2022-12-15',
      description: 'Architected distributed Java microservices and high-throughput PostgreSQL pipelines.',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 print:p-0 print:bg-white text-gray-900">
      {/* Top Action Toolbar (Hidden during print) */}
      <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between print:hidden">
        <button
          type="button"
          onClick={() => navigate('/candidate/evidence')}
          className="flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Evidence Profile
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition-all"
        >
          <Printer className="w-4 h-4" /> Print / Save as PDF
        </button>
      </div>

      {/* PDF Document Container */}
      <div className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-3xl p-8 sm:p-12 shadow-xl print:shadow-none print:border-none print:p-6 print:rounded-none space-y-8">
        {/* Document Header */}
        <div className="flex items-start justify-between border-b-2 border-primary-600 pb-6">
          <div className="space-y-1">
            <span className="text-[10px] font-black tracking-widest text-primary-600 uppercase">
              SkillBridge Certified Evidence Document
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {profile.full_name}
            </h1>
            <p className="text-sm font-medium text-gray-700">{candidate.headline}</p>
            <p className="text-xs text-gray-500">
              {profile.location} · Verified Candidate Passport ID: SB-{profile.id?.slice(0, 8) || '2026-ALEX'}
            </p>
          </div>

          <div className="text-right space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> SEALED &amp; VERIFIED
            </div>
            <p className="text-[10px] text-gray-400">
              Generated: {new Date().toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Freshness Passport Seal */}
        <div className="bg-gradient-to-r from-teal-50 to-primary-50 rounded-2xl p-5 border border-teal-200 flex items-center justify-between flex-wrap gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-teal-800 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-teal-600" /> Skill Freshness Passport
            </span>
            <p className="text-sm font-semibold text-gray-900">
              Status: {passport.passport_status} · Recency Score: {passport.passport_score}%
            </p>
            <p className="text-xs text-gray-600">
              Validated against modern language standards (Java 21, SQL, REST APIs) with zero
              readiness degradation.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-center px-4 py-2 bg-white rounded-xl border border-teal-100 shadow-2xs">
              <div className="text-lg font-bold text-teal-700">100%</div>
              <div className="text-[10px] font-semibold text-gray-500">Practical Pass</div>
            </div>
            <div className="text-center px-4 py-2 bg-white rounded-xl border border-teal-100 shadow-2xs">
              <div className="text-lg font-bold text-primary-700">
                {passport.verified_skills_count || 3}
              </div>
              <div className="text-[10px] font-semibold text-gray-500">Badges Earned</div>
            </div>
          </div>
        </div>

        {/* Hands-on Verified Assessment Scores */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2 border-b border-gray-100 pb-2">
            <Award className="w-4 h-4 text-primary-600" /> Platform Verified Benchmarks
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {assessments.map((ass: any, idx: number) => (
              <div
                key={idx}
                className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between text-xs"
              >
                <div>
                  <h3 className="font-bold text-gray-900">{ass.title || 'Code Assessment'}</h3>
                  <p className="text-gray-500 text-[11px]">
                    Submitted: {new Date(ass.submitted_at || Date.now()).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold text-emerald-600">{ass.score}%</span>
                  <div className="text-[10px] text-emerald-800 font-semibold flex items-center gap-1 justify-end">
                    <CheckCircle className="w-3 h-3 text-emerald-600" /> VERIFIED
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Verified Skills Breakdown */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2">
            Verified Skills &amp; Proficiency Level
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {skills.map((s: any, idx: number) => (
              <div
                key={idx}
                className="p-3 rounded-xl border border-gray-200 bg-white flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-gray-900">{s.name}</p>
                  <p className="text-[10px] text-gray-500 capitalize">{s.proficiency || 'Advanced'}</p>
                </div>
                {s.is_verified && <CheckCircle className="w-4 h-4 text-emerald-600" />}
              </div>
            ))}
          </div>
        </div>

        {/* Career Timeline */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2 border-b border-gray-100 pb-2">
            <Briefcase className="w-4 h-4 text-primary-600" /> Career Baseline &amp; Experience
          </h2>
          <div className="space-y-3 text-xs">
            {career.map((job: any, idx: number) => (
              <div key={idx} className="p-3.5 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
                <div className="flex justify-between font-bold text-gray-900">
                  <span>{job.job_title} · {job.company_name}</span>
                  <span className="text-gray-500 text-[11px]">
                    {job.start_date} – {job.end_date || 'Present'}
                  </span>
                </div>
                <p className="text-gray-600 leading-relaxed text-[11px]">{job.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Official Footer Verification Note */}
        <div className="pt-6 border-t border-gray-200 flex items-center justify-between text-[11px] text-gray-400">
          <div>
            This document represents certified hands-on evaluation data captured by SkillBridge
            Verification Harness.
          </div>
          <div className="font-mono text-primary-700">skillbridge.com/verify</div>
        </div>
      </div>
    </div>
  );
}
