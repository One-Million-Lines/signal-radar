import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PreviewHeader from '@/components/PreviewHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  Play, Sparkles, ToggleLeft, ToggleRight,
  Clock, CheckCircle, XCircle, Loader2, ExternalLink
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { mockProjects, mockSignals, mockRuns } from '@/data/mockData';
import type { Signal, Run } from '@/types';

const GROUP_LABELS: Record<string, string> = { problem: 'Problem', alternative: 'Alternative', question: 'Question' };
const GROUP_COLORS: Record<string, string> = {
  problem: 'bg-destructive/15 text-destructive border-destructive/30',
  alternative: 'bg-warning/15 text-warning border-warning/30',
  question: 'bg-primary/15 text-primary border-primary/30',
};

export default function PreviewProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const project = mockProjects.find(p => p._id === id) ?? mockProjects[0];
  const signals = mockSignals.filter(s => s.projectId === id || id === 'demo-1');
  const runs = mockRuns;

  return (
    <div className="min-h-screen">
      <PreviewHeader projectName={project.name} backTo="/preview" />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-xl font-bold text-foreground">{project.name}</h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-xl">{project.description}</p>
            {project.subreddits?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {project.subreddits.map(s => (
                  <Badge key={s} variant="secondary" className="text-xs">r/{s}</Badge>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate(`/preview/project/${id}/feed`)}>
              <ExternalLink className="h-4 w-4 mr-1.5" /> Feed
            </Button>
            <Button size="sm" disabled className="gap-1.5 opacity-50">
              <Play className="h-4 w-4" /> Run now
            </Button>
          </div>
        </div>

        <Tabs defaultValue="signals">
          <TabsList className="mb-6">
            <TabsTrigger value="signals">Signals ({signals.length})</TabsTrigger>
            <TabsTrigger value="runs">Runs ({runs.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="signals">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Phrases used to search Reddit.</p>
                <Button variant="secondary" size="sm" disabled className="gap-1.5 opacity-50">
                  <Sparkles className="h-4 w-4" /> Generate with AI
                </Button>
              </div>
              {(['problem', 'alternative', 'question'] as const).map(group => {
                const grouped = signals.filter(s => s.group === group);
                if (!grouped.length) return null;
                return (
                  <div key={group}>
                    <div className="flex items-center gap-2 mb-3">
                      <Badge className={`text-xs border ${GROUP_COLORS[group]}`} variant="outline">
                        {GROUP_LABELS[group]}
                      </Badge>
                      <Separator className="flex-1" />
                      <span className="text-xs text-muted-foreground">{grouped.length}</span>
                    </div>
                    <div className="space-y-1.5">
                      {grouped.map(signal => (
                        <div
                          key={signal._id}
                          className={`flex items-center gap-2 px-3 py-2 rounded-md border ${
                            signal.isActive ? 'border-border bg-card' : 'border-border/40 bg-muted/30 opacity-60'
                          }`}
                        >
                          {signal.isActive
                            ? <ToggleRight className="h-4 w-4 text-primary" />
                            : <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                          }
                          <span className="text-sm flex-1">{signal.phrase}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="runs">
            <div className="space-y-2">
              {runs.map(run => (
                <Card key={run._id} className="border-border">
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-4 w-4 text-success" />
                        <div>
                          <div className="text-sm font-medium text-foreground capitalize">{run.status}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                      {run.stats && (
                        <div className="flex gap-4 text-xs text-muted-foreground">
                          <span>{run.stats.fetched ?? 0} fetched</span>
                          <span className="text-success">{run.stats.saved ?? 0} saved</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
