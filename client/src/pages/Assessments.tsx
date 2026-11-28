import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  FileCode,
  Globe,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';

interface AssessmentTask {
  id: string;
  type: 'java' | 'sql' | 'rest';
  title: string;
  skill_name: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  time_limit_minutes: number;
  description: string;
  instructions: string;
  starter_code: string;
  passing_score: number;
}

interface TestResult {
  name: string;
  passed: boolean;
  message: string;
}

interface EvaluationResult {
  score: number;
  passed: boolean;
  feedback: string;
  test_results: TestResult[];
  skill_verified?: string;
}

interface SubmissionHistoryItem {
  id: string;
  assessment_id: string;
  score: number;
  passed: boolean;
  feedback?: string;
  submitted_at: string;
}

export const Assessments: React.FC = () => {
  const [tasks, setTasks] = useState<AssessmentTask[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('java-stream-task');
  const [code, setCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [history, setHistory] = useState<SubmissionHistoryItem[]>([]);

  // 1. Fetch available tasks and candidate submissions
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, historyRes] = await Promise.allSettled([
        api.get<{ assessments?: AssessmentTask[] }>('/assessments'),
        api.get<{ submissions?: SubmissionHistoryItem[] }>('/assessments/submissions'),
      ]);

      if (tasksRes.status === 'fulfilled' && tasksRes.value?.assessments) {
        setTasks(tasksRes.value.assessments);
        const currentTask = tasksRes.value.assessments.find((t) => t.id === selectedTaskId);
        if (currentTask && !code) {
          setCode(currentTask.starter_code);
        }
      }

      if (historyRes.status === 'fulfilled' && historyRes.value?.submissions) {
        setHistory(historyRes.value.submissions);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load assessments';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedTaskId, code]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const activeTask = tasks.find((t) => t.id === selectedTaskId) || tasks[0];

  const handleSelectTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setEvaluation(null);
    const chosen = tasks.find((t) => t.id === taskId);
    if (chosen) {
      setCode(chosen.starter_code);
    }
  };

  const handleResetCode = () => {
    if (activeTask) {
      setCode(activeTask.starter_code);
      setEvaluation(null);
      toast.success('Starter code restored.');
    }
  };

  const handleSubmitAssessment = async () => {
    if (!code.trim()) {
      toast.error('Please write or review your code before submitting.');
      return;
    }

    setSubmitting(true);
    setEvaluation(null);

    try {
      const res = await api.post<EvaluationResult>('/assessments/submit', {
        assessment_id: activeTask.id,
        code_or_answers: code,
        time_taken_minutes: 12,
      });

      setEvaluation(res);
      if (res.passed) {
        toast.success(`Assessment Passed! ${res.skill_verified || activeTask.skill_name} is now verified on your profile!`);
      } else {
        toast.error(`Score: ${res.score}%. Passing requires ${activeTask.passing_score}%. Review the test results.`);
      }

      // Refresh history
      const historyRes = await api.get<{ submissions?: SubmissionHistoryItem[] }>('/assessments/submissions');
      if (historyRes.submissions) setHistory(historyRes.submissions);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Assessment submission failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Award className="h-6 w-6 text-primary-600" />
          Technical Skill Assessments
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Complete working Java, SQL, and REST tasks to prove your readiness, refresh your skills,
          and automatically earn verified evidence badges.
        </p>
      </div>

      {/* Task Selector Tabs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {tasks.map((task) => {
          const isSelected = task.id === selectedTaskId;
          const icon =
            task.type === 'java' ? (
              <FileCode className="h-5 w-5 text-amber-600" />
            ) : task.type === 'sql' ? (
              <Database className="h-5 w-5 text-blue-600" />
            ) : (
              <Globe className="h-5 w-5 text-emerald-600" />
            );

          return (
            <button
              key={task.id}
              type="button"
              onClick={() => handleSelectTask(task.id)}
              className={`card text-left p-4 transition-all ${
                isSelected
                  ? 'ring-2 ring-primary-600 bg-primary-50/30 border-primary-200'
                  : 'hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-bold text-gray-900 text-sm">
                  {icon}
                  {task.skill_name} Task
                </span>
                <Badge variant="outline" className="capitalize text-[10px]">
                  {task.difficulty}
                </Badge>
              </div>
              <h4 className="mt-2 text-xs font-semibold text-gray-800 line-clamp-1">{task.title}</h4>
              <p className="mt-1 text-[11px] text-gray-500 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {task.time_limit_minutes} mins · Pass: {task.passing_score}%
              </p>
            </button>
          );
        })}
      </div>

      {activeTask && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Instructions Column */}
          <div className="space-y-6 lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-primary-600" />
                  Task Instructions
                </CardTitle>
                <CardDescription>{activeTask.title}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs text-gray-700 leading-relaxed">
                <div>
                  <span className="font-bold text-gray-900 block mb-1">Scenario:</span>
                  <p>{activeTask.description}</p>
                </div>
                <div>
                  <span className="font-bold text-gray-900 block mb-1">Requirements:</span>
                  <p className="bg-gray-50 border p-3 rounded-lg font-mono text-[11px]">
                    {activeTask.instructions}
                  </p>
                </div>
                <div className="rounded-lg border border-accent-100 bg-accent-50/50 p-3">
                  <span className="font-bold text-accent-900 block mb-0.5">Verification Benefit:</span>
                  <p className="text-accent-800 text-[11px]">
                    Scoring ≥ {activeTask.passing_score}% immediately marks{' '}
                    <span className="font-bold">{activeTask.skill_name}</span> as Demonstrated &amp; Verified in your
                    Skill Gap matrix and adds a badge to your Evidence Profile.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Evaluation Results Card (when evaluated) */}
            {evaluation && (
              <Card className={evaluation.passed ? 'border-emerald-300 bg-emerald-50/20' : 'border-amber-300 bg-amber-50/20'}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      {evaluation.passed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-amber-600" />
                      )}
                      Assessment Outcome
                    </CardTitle>
                    <span
                      className={`text-lg font-extrabold ${
                        evaluation.passed ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {evaluation.score}%
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <p className="font-medium text-gray-800">{evaluation.feedback}</p>

                  <div className="space-y-1.5 pt-2 border-t border-gray-200/60">
                    <span className="font-bold text-gray-700 block text-[11px]">Test Cases Execution:</span>
                    {evaluation.test_results?.map((t, idx) => (
                      <div key={idx} className="flex items-center justify-between py-1 border-b border-gray-100 last:border-0">
                        <span className="text-gray-700">{t.name}</span>
                        <span
                          className={`font-semibold text-[10px] px-2 py-0.5 rounded-full ${
                            t.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {t.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Interactive Code Editor & Runner Column */}
          <div className="space-y-4 lg:col-span-2">
            <Card className="flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-gray-800">
                  <Code2 className="h-4 w-4 text-primary-600" />
                  {activeTask.type === 'java'
                    ? 'SkillProcessor.java'
                    : activeTask.type === 'sql'
                    ? 'query.sql'
                    : 'endpoint_spec.json'}
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleResetCode} className="text-xs">
                    <RotateCcw className="h-3 w-3 mr-1" />
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSubmitAssessment}
                    disabled={submitting}
                    className="bg-accent-600 hover:bg-accent-700 text-white gap-1.5"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Evaluating...
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Run &amp; Submit
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <textarea
                  rows={18}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Write your code or query solution here..."
                  className="w-full font-mono text-xs p-4 bg-slate-900 text-slate-100 rounded-b-xl focus:outline-none resize-y selection:bg-primary-700"
                  spellCheck={false}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Submissions History Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary-600" />
            Verified Assessment Submissions ({history.length})
          </CardTitle>
          <CardDescription>
            Stored results in Supabase. Passing scores automatically back your Skill Freshness Passport.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {history.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-gray-50 text-[11px] uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-6 py-3 font-bold">Assessment ID</th>
                    <th className="px-6 py-3 font-bold">Score</th>
                    <th className="px-6 py-3 font-bold">Status</th>
                    <th className="px-6 py-3 font-bold">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {history.map((sub, idx) => (
                    <tr key={sub.id || idx} className="hover:bg-gray-50/50">
                      <td className="px-6 py-3.5 font-mono text-gray-800">{sub.assessment_id}</td>
                      <td className="px-6 py-3.5 font-bold text-gray-900">{sub.score}%</td>
                      <td className="px-6 py-3.5">
                        {sub.passed ? (
                          <Badge variant="success" className="text-[10px]">
                            PASSED
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="text-[10px]">
                            RETRY
                          </Badge>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-gray-500">
                        {new Date(sub.submitted_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-gray-500">
              No submissions logged yet. Pick any task above and click "Run &amp; Submit".
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Assessments;
