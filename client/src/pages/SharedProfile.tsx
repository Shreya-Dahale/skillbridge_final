import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FolderGit2,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';

export const SharedProfile: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchShared = async () => {
      try {
        const res = await api.get<any>(`/evidence/shared/${token}`);
        setData(res);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Shared profile unavailable or private.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchShared();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="card max-w-md text-center p-8 space-y-4">
          <ShieldCheck className="h-12 w-12 text-gray-400 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">Profile Not Accessible</h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            {error || 'This candidate profile is either private or the sharing link has expired.'}
          </p>
          <Link to="/">
            <Button size="sm">Go to SkillBridge</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { profile, candidateProfile, careerHistory, skills, projects, evidence, assessmentResults, shareSettings } = data;

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Top Header Card */}
        <Card className="overflow-hidden shadow-sm">
          <div className="h-24 bg-gradient-to-r from-emerald-800 via-teal-700 to-primary-700" />
          <CardContent className="px-6 pb-6 pt-0">
            <div className="-mt-12 space-y-2">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-900">{profile?.full_name || 'Candidate'}</h1>
                <Badge variant="success" className="gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Evidence Profile
                </Badge>
              </div>
              <p className="text-sm font-medium text-gray-700">{candidateProfile?.headline}</p>
              {profile?.bio && <p className="text-xs text-gray-600 leading-relaxed max-w-2xl">{profile.bio}</p>}
            </div>
          </CardContent>
        </Card>

        {/* Skills Section (If permitted) */}
        {shareSettings?.includes_skills && skills && skills.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Award className="h-4 w-4 text-primary-600" />
                Verified Technical Skills
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {skills.map((s: any, idx: number) => (
                  <span
                    key={idx}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      s.is_verified ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {s.is_verified && <CheckCircle2 className="h-3 w-3 text-emerald-600" />}
                    {s.name}
                    {s.proficiency && <span className="opacity-70 font-normal">· {s.proficiency}</span>}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Assessments Section (If permitted) */}
        {shareSettings?.includes_assessments && assessmentResults && assessmentResults.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-primary-600" />
                Hands-On Assessment Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {assessmentResults.map((a: any, idx: number) => (
                  <div key={idx} className="rounded-lg border p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-gray-900 flex items-center gap-2">
                        <span>Score: {a.score}%</span>
                        <Badge variant={a.passed ? 'success' : 'destructive'} className="text-[10px]">
                          {a.passed ? 'PASSED & VERIFIED' : 'PENDING'}
                        </Badge>
                      </div>
                      <p className="text-gray-500 mt-0.5">Verified on {new Date(a.submitted_at).toLocaleDateString()}</p>
                    </div>
                    {a.passed && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Career History (If permitted) */}
        {shareSettings?.includes_career_history && careerHistory && careerHistory.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary-600" />
                Career History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {careerHistory.map((item: any, idx: number) => (
                  <div key={idx} className="border-l-2 border-primary-500 pl-4 py-1 space-y-1">
                    <h4 className="text-sm font-bold text-gray-900">{item.job_title}</h4>
                    <p className="text-xs font-medium text-primary-700">{item.company_name}</p>
                    <span className="text-[11px] text-gray-500">
                      {item.start_date} – {item.is_current ? 'Present' : item.end_date || 'Completed'}
                    </span>
                    {item.description && <p className="text-xs text-gray-600 pt-1 leading-relaxed">{item.description}</p>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Portfolio Projects (If permitted) */}
        {shareSettings?.includes_projects && projects && projects.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-primary-600" />
                Featured Portfolio Projects
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {projects.map((proj: any, idx: number) => (
                  <div key={idx} className="rounded-lg border p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-gray-900">{proj.title}</h4>
                      {proj.project_url && (
                        <a href={proj.project_url} target="_blank" rel="noreferrer" className="text-primary-600">
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {proj.description && <p className="text-gray-600">{proj.description}</p>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Evidence & Certifications (If permitted) */}
        {shareSettings?.includes_evidence && evidence && evidence.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-primary-600" />
                Certifications &amp; Credentials
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {evidence.map((ev: any, idx: number) => (
                  <div key={idx} className="rounded-lg border p-3 text-xs space-y-0.5">
                    <div className="font-bold text-gray-900">{ev.title}</div>
                    <div className="text-gray-600 font-medium">{ev.issued_by}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default SharedProfile;
