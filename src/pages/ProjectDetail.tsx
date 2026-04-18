import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/apiClient';
import AppHeader from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  Play, Sparkles, Plus, Trash2, ToggleLeft, ToggleRight,
  Clock, CheckCircle, XCircle, Loader2, ExternalLink, Settings2
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { Signal, Run } from '@/types';

const GROUP_LABELS: Record<string, string> = {
  problem: 'Problem',
  alternative: 'Alternative',
  question: 'Question',
};

const GROUP_COLORS: Record<string, string> = {
  problem: 'bg-destructive/15 text-destructive border-destructive/30',
  alternative: 'bg-warning/15 text-warning border-warning/30',
  question: 'bg-primary/15 text-primary border-primary/30',
};

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editSubreddits, setEditSubreddits] = useState(false);
  const [subredditInput, setSubredditInput] = useState('');

  const { data: project, isLoading: loadingProject } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id!),
    enabled: !!id,
  });

  const { data: signalsData, isLoading: loadingSignals } = useQuery({
    queryKey: ['signals', id],
    queryFn: () => api.getSignals(id!),
    enabled: !!id,
  });

  const { data: runsData, isLoading: loadingRuns } = useQuery({
    queryKey: ['runs', id],
    queryFn: () => api.getRuns(id!),
    enabled: !!id,
    refetchInterval: (data) => {
      const runs = data?.state?.data?.runs ?? [];
      const hasRunning = runs.some((r: Run) => r.status === 'running' || r.status === 'pending');
      return hasRunning ? 3000 : false;
    },
  });

  const generateMutation = useMutation({
    mutationFn: () => api.generateSignals(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['signals', id] });
      toast.success('Signals generated');
    },
    onError: () => toast.error('Failed to generate signals'),
  });

  const runMutation = useMutation({
    mutationFn: () => api.triggerRun(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['runs', id] });
      toast.success('Run started');
    },
    onError: () => toast.error('Failed to start run'),
  });

  const subredditMutation = useMutation({
    mutationFn: (subreddits: string[]) => api.updateProject(id!, { subreddits } as any),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setEditSubreddits(false);
      toast.success('Subreddits updated');
    },
    onError: () => toast.error('Failed to update subreddits'),
  });

  const signals = signalsData?.signals ?? [];
  const runs = runsData?.runs ?? [];
  const activeRun = runs.find((r: Run) => r.status === 'running' || r.status === 'pending');

  if (loadingProject) {
    return (
      <div className="min-h-screen">
        <AppHeader backTo="/" backLabel="Dashboard" />
        <main className="max-w-5xl mx-auto px-4 py-8 space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
          <Skeleton className="h-64 w-full" />
        </main>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="min-h-screen">
      <AppHeader projectName={project.name} backTo="/" backLabel="Dashboard" />
      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-xl font-bold text-foreground">{project.name}</h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-xl">{project.description}</p>
            {project.subreddits?.length > 0 && !editSubreddits && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {project.subreddits.map((s: string) => (
                  <Badge key={s} variant="secondary" className="text-xs">r/{s}</Badge>
                ))}
                <button
                  onClick={() => { setSubredditInput(project.subreddits.join(', ')); setEditSubreddits(true); }}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {(!project.subreddits?.length && !editSubreddits) && (
              <button
                onClick={() => { setSubredditInput(''); setEditSubreddits(true); }}
                className="mt-2 text-xs text-primary hover:underline"
              >
                + Add subreddits to monitor
              </button>
            )}
            {editSubreddits && (
              <div className="flex items-center gap-2 mt-2">
                <Input
                  value={subredditInput}
                  onChange={e => setSubredditInput(e.target.value)}
                  placeholder="r/sales, r/entrepreneur, r/productivity"
                  className="text-xs h-8 flex-1"
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      const subs = subredditInput.split(',').map(s => s.trim().replace(/^r\//, '')).filter(Boolean);
                      subredditMutation.mutate(subs);
                    }
                    if (e.key === 'Escape') setEditSubreddits(false);
                  }}
                />
                <Button
                  size="sm"
                  className="h-8 text-xs"
                  disabled={subredditMutation.isPending}
                  onClick={() => {
                    const subs = subredditInput.split(',').map(s => s.trim().replace(/^r\//, '')).filter(Boolean);
                    subredditMutation.mutate(subs);
                  }}
                >
                  Save
                </Button>
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setEditSubreddits(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/project/${id}/feed`)}
            >
              <ExternalLink className="h-4 w-4 mr-1.5" />
              Feed
            </Button>
            <Button
              size="sm"
              onClick={() => runMutation.mutate()}
              disabled={runMutation.isPending || !!activeRun}
              className="gap-1.5"
            >
              {activeRun ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Running…</>
              ) : (
                <><Play className="h-4 w-4" /> Run now</>
              )}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="signals">
          <TabsList className="mb-6">
            <TabsTrigger value="signals">Signals ({signals.length})</TabsTrigger>
            <TabsTrigger value="runs">Runs ({runs.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="signals">
            <SignalsPanel
              projectId={id!}
              signals={signals}
              loading={loadingSignals}
              onGenerate={() => generateMutation.mutate()}
              generating={generateMutation.isPending}
            />
          </TabsContent>

          <TabsContent value="runs">
            <RunsPanel runs={runs} loading={loadingRuns} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function SignalsPanel({
  projectId, signals, loading, onGenerate, generating,
}: {
  projectId: string;
  signals: Signal[];
  loading: boolean;
  onGenerate: () => void;
  generating: boolean;
}) {
  const queryClient = useQueryClient();
  const [newPhrase, setNewPhrase] = useState('');
  const [newGroup, setNewGroup] = useState<Signal['group']>('problem');

  const addMutation = useMutation({
    mutationFn: (data: { phrase: string; group: Signal['group'] }) =>
      api.createSignal(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['signals', projectId] });
      setNewPhrase('');
      toast.success('Signal added');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (signalId: string) => api.deleteSignal(projectId, signalId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['signals', projectId] }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ signalId, isActive }: { signalId: string; isActive: boolean }) =>
      api.updateSignal(projectId, signalId, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['signals', projectId] }),
  });

  const grouped = {
    problem: signals.filter(s => s.group === 'problem'),
    alternative: signals.filter(s => s.group === 'alternative'),
    question: signals.filter(s => s.group === 'question'),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Phrases used to search Reddit. Edit them to improve match quality.
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={onGenerate}
          disabled={generating}
          className="gap-1.5"
        >
          <Sparkles className="h-4 w-4" />
          {generating ? 'Generating…' : 'Generate with AI'}
        </Button>
      </div>

      {/* Add Signal */}
      <Card className="border-border">
        <CardContent className="pt-4">
          <div className="flex gap-2">
            <select
              value={newGroup}
              onChange={e => setNewGroup(e.target.value as Signal['group'])}
              className="text-sm border border-border rounded-md px-3 py-2 bg-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="problem">Problem</option>
              <option value="alternative">Alternative</option>
              <option value="question">Question</option>
            </select>
            <Input
              value={newPhrase}
              onChange={e => setNewPhrase(e.target.value)}
              placeholder="Add a phrase…"
              className="flex-1"
              onKeyDown={e => {
                if (e.key === 'Enter' && newPhrase.trim()) {
                  addMutation.mutate({ phrase: newPhrase.trim(), group: newGroup });
                }
              }}
            />
            <Button
              size="sm"
              disabled={!newPhrase.trim() || addMutation.isPending}
              onClick={() => addMutation.mutate({ phrase: newPhrase.trim(), group: newGroup })}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      ) : signals.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          No signals yet. Generate with AI or add manually.
        </div>
      ) : (
        <div className="space-y-6">
          {(['problem', 'alternative', 'question'] as const).map(group => (
            grouped[group].length > 0 && (
              <div key={group}>
                <div className="flex items-center gap-2 mb-3">
                  <Badge className={`text-xs border ${GROUP_COLORS[group]}`} variant="outline">
                    {GROUP_LABELS[group]}
                  </Badge>
                  <Separator className="flex-1" />
                  <span className="text-xs text-muted-foreground">{grouped[group].length}</span>
                </div>
                <div className="space-y-1.5">
                  {grouped[group].map(signal => (
                    <div
                      key={signal._id}
                      className={`flex items-center gap-2 px-3 py-2 rounded-md border ${
                        signal.isActive ? 'border-border bg-card' : 'border-border/40 bg-muted/30 opacity-60'
                      }`}
                    >
                      <button
                        onClick={() => toggleMutation.mutate({ signalId: signal._id, isActive: !signal.isActive })}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {signal.isActive
                          ? <ToggleRight className="h-4 w-4 text-primary" />
                          : <ToggleLeft className="h-4 w-4" />
                        }
                      </button>
                      <span className="text-sm flex-1">{signal.phrase}</span>
                      <button
                        onClick={() => deleteMutation.mutate(signal._id)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          ))}
        </div>
      )}
    </div>
  );
}

function RunsPanel({ runs, loading }: { runs: Run[]; loading: boolean }) {
  if (loading) return <Skeleton className="h-32 w-full" />;
  if (runs.length === 0) return (
    <div className="text-center py-12 text-muted-foreground text-sm">
      No runs yet. Click "Run now" to start collecting signals.
    </div>
  );

  return (
    <div className="space-y-2">
      {runs.map(run => (
        <Card key={run._id} className="border-border">
          <CardContent className="py-3 px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <RunStatusIcon status={run.status} />
                <div>
                  <div className="text-sm font-medium text-foreground capitalize">{run.status}</div>
                  <div className="text-xs text-muted-foreground">
                    {run.startedAt && formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
                  </div>
                </div>
              </div>
              {run.status === 'done' && run.stats && (
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span>{run.stats.fetched ?? 0} fetched</span>
                  <span className="text-success">{run.stats.saved ?? 0} saved</span>
                  {(run.stats.errors ?? 0) > 0 && <span className="text-destructive">{run.stats.errors} errors</span>}
                </div>
              )}
            </div>
            {run.status === 'failed' && run.stats && (
              <div className="mt-2 px-3 py-2 rounded-md bg-destructive/10 border border-destructive/20">
                <p className="text-xs font-medium text-destructive">Run failed</p>
                {run.stats.message && (
                  <p className="text-xs text-destructive/80 mt-0.5">{run.stats.message}</p>
                )}
                {!run.stats.message && (run.stats.errors ?? 0) > 0 && (
                  <p className="text-xs text-destructive/80 mt-0.5">{run.stats.errors} error(s) during execution</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function RunStatusIcon({ status }: { status: Run['status'] }) {
  switch (status) {
    case 'done': return <CheckCircle className="h-4 w-4 text-success" />;
    case 'failed': return <XCircle className="h-4 w-4 text-destructive" />;
    case 'running': return <Loader2 className="h-4 w-4 text-primary animate-spin" />;
    default: return <Clock className="h-4 w-4 text-muted-foreground" />;
  }
}
