import { useState } from 'react';
import { useParams } from 'react-router-dom';
import PreviewHeader from '@/components/PreviewHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  CheckCircle, XCircle, Star, MessageSquare, ExternalLink,
  ChevronDown, ChevronUp, Flame
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { mockProjects, mockOpportunities } from '@/data/mockData';
import type { Opportunity } from '@/types';

const INTENT_BADGE: Record<string, string> = {
  high: 'bg-accent/20 text-accent border-accent/40',
  med: 'bg-warning/20 text-warning border-warning/40',
  low: 'bg-muted text-muted-foreground border-border',
};

const STATUS_ACTIONS = [
  { value: 'relevant', label: 'Relevant', icon: CheckCircle, className: 'text-success hover:bg-success/10' },
  { value: 'ignored', label: 'Ignore', icon: XCircle, className: 'text-muted-foreground hover:bg-muted' },
  { value: 'saved', label: 'Save', icon: Star, className: 'text-accent hover:bg-accent/10' },
  { value: 'replied', label: 'Replied', icon: MessageSquare, className: 'text-primary hover:bg-primary/10' },
];

export default function PreviewOpportunityFeed() {
  const { id: projectId } = useParams<{ id: string }>();
  const project = mockProjects.find(p => p._id === projectId);
  const [statusFilter, setStatusFilter] = useState('all');
  const [intentFilter, setIntentFilter] = useState('all');
  const [localStatuses, setLocalStatuses] = useState<Record<string, string>>({});

  const opportunities = mockOpportunities
    .filter(o => !projectId || o.projectId === projectId || projectId === 'demo-1')
    .filter(o => {
      const status = localStatuses[o._id] ?? o.status;
      return statusFilter === 'all' || status === statusFilter;
    })
    .filter(o => intentFilter === 'all' || o.intentStrength === intentFilter);

  function handleStatusChange(oppId: string, newStatus: string) {
    setLocalStatuses(prev => ({ ...prev, [oppId]: newStatus }));
  }

  return (
    <div className="min-h-screen">
      <PreviewHeader
        projectName={project?.name}
        backTo={projectId ? `/preview/project/${projectId}` : '/preview'}
      />

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-foreground">Opportunity Feed</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{opportunities.length} match{opportunities.length !== 1 ? 'es' : ''}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="relevant">Relevant</SelectItem>
              <SelectItem value="saved">Saved</SelectItem>
              <SelectItem value="ignored">Ignored</SelectItem>
              <SelectItem value="replied">Replied</SelectItem>
            </SelectContent>
          </Select>

          <Select value={intentFilter} onValueChange={setIntentFilter}>
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue placeholder="Intent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All intent</SelectItem>
              <SelectItem value="high">High intent</SelectItem>
              <SelectItem value="med">Medium intent</SelectItem>
              <SelectItem value="low">Low intent</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {opportunities.length === 0 ? (
          <div className="text-center py-24 space-y-3">
            <div className="text-3xl">📭</div>
            <p className="text-muted-foreground text-sm">No opportunities found with current filters.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {opportunities.map(opp => (
              <PreviewOpportunityCard
                key={opp._id}
                opportunity={opp}
                currentStatus={localStatuses[opp._id] ?? opp.status}
                onStatusChange={(status) => handleStatusChange(opp._id, status)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function PreviewOpportunityCard({
  opportunity: opp, currentStatus, onStatusChange,
}: {
  opportunity: Opportunity;
  currentStatus: string;
  onStatusChange: (status: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const score = opp.score ?? 0;
  const scoreColor = score >= 7 ? 'text-accent' : score >= 4 ? 'text-warning' : 'text-muted-foreground';

  return (
    <Card className={`border-border bg-card transition-colors ${currentStatus !== 'pending' ? 'opacity-75' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={`text-lg font-bold tabular-nums w-8 text-center flex-shrink-0 mt-0.5 ${scoreColor}`}>
            {score}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={`text-xs border ${INTENT_BADGE[opp.intentStrength]}`} variant="outline">
                {opp.intentStrength === 'high' && <Flame className="h-3 w-3 mr-1" />}
                {opp.intentStrength} intent
              </Badge>
              <span className="text-xs text-muted-foreground">r/{opp.subreddit}</span>
              <span className="text-xs text-muted-foreground">u/{opp.author}</span>
              <span className="text-xs text-muted-foreground">
                {opp.createdAt && formatDistanceToNow(new Date(opp.createdAt), { addSuffix: true })}
              </span>
              {currentStatus !== 'pending' && (
                <Badge variant="secondary" className="text-xs capitalize">{currentStatus}</Badge>
              )}
            </div>

            {opp.postTitle && (
              <p className="text-sm font-medium text-foreground line-clamp-2">{opp.postTitle}</p>
            )}

            <p className={`text-sm text-muted-foreground ${expanded ? '' : 'line-clamp-3'}`}>
              {opp.text}
            </p>

            {opp.text && opp.text.length > 200 && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-xs text-primary flex items-center gap-1 hover:underline"
              >
                {expanded ? <><ChevronUp className="h-3 w-3" />Show less</> : <><ChevronDown className="h-3 w-3" />Show more</>}
              </button>
            )}

            {expanded && (
              <div className="space-y-2 pt-2 border-t border-border">
                {opp.reasoning && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Why it matched</p>
                    <p className="text-sm text-foreground">{opp.reasoning}</p>
                  </div>
                )}
                {opp.suggestedAngle && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Suggested angle</p>
                    <p className="text-sm text-primary">{opp.suggestedAngle}</p>
                  </div>
                )}
                {opp.matchedSignals?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {opp.matchedSignals.map(s => (
                      <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Separator className="my-2" />

            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                {STATUS_ACTIONS.map(action => (
                  <Button
                    key={action.value}
                    variant="ghost"
                    size="sm"
                    className={`h-7 text-xs gap-1 ${action.className} ${currentStatus === action.value ? 'bg-current/10' : ''}`}
                    onClick={() => onStatusChange(action.value)}
                  >
                    <action.icon className="h-3.5 w-3.5" />
                    {action.label}
                  </Button>
                ))}
              </div>
              <a
                href={opp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground"
                onClick={e => e.stopPropagation()}
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
