import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/apiClient';
import AppHeader from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  CheckCircle, XCircle, Star, MessageSquare, ExternalLink,
  ChevronDown, ChevronUp, Flame, RefreshCw, Clock
} from 'lucide-react';
import { formatDistanceToNow, differenceInHours } from 'date-fns';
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

export default function OpportunityFeed() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('pending');
  const [intentFilter, setIntentFilter] = useState('all');
  const [subredditFilter, setSubredditFilter] = useState('all');
  const [groupBySubreddit, setGroupBySubreddit] = useState(false);
  const [skip, setSkip] = useState(0);
  const LIMIT = 20;

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => api.getProject(projectId!),
    enabled: !!projectId,
  });

  const { data: communitiesData } = useQuery({
    queryKey: ['communities', projectId],
    queryFn: () => api.getCommunities(projectId || undefined),
    enabled: true,
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['opportunities', projectId, statusFilter, intentFilter, subredditFilter, skip],
    queryFn: () => api.getOpportunities({
      projectId: projectId || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      intentStrength: intentFilter !== 'all' ? intentFilter : undefined,
      subreddit: subredditFilter !== 'all' ? subredditFilter : undefined,
      limit: LIMIT,
      skip,
    }),
    enabled: true,
  });

  const opportunities = data?.opportunities ?? [];
  const total = data?.total ?? 0;
  const communities = communitiesData?.communities ?? [];

  const groupedOpportunities = useMemo(() => {
    if (!groupBySubreddit) return null;
    const groups: Record<string, Opportunity[]> = {};
    for (const opp of opportunities) {
      const sub = opp.subreddit || 'unknown';
      if (!groups[sub]) groups[sub] = [];
      groups[sub].push(opp);
    }
    return Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  }, [opportunities, groupBySubreddit]);

  function handleFilterChange(setter: (v: string) => void) {
    return (v: string) => { setter(v); setSkip(0); };
  }

  return (
    <div className="min-h-screen">
      <AppHeader
        projectName={project?.name}
        backTo={projectId ? `/project/${projectId}` : '/'}
        backLabel={project?.name || 'Back'}
      />

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-foreground">Opportunity Feed</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{total} match{total !== 1 ? 'es' : ''}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={groupBySubreddit ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setGroupBySubreddit(!groupBySubreddit)}
              className="gap-1.5 text-xs"
            >
              Group by community
            </Button>
            <Button variant="ghost" size="sm" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          <Select value={statusFilter} onValueChange={handleFilterChange(setStatusFilter)}>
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

          <Select value={intentFilter} onValueChange={handleFilterChange(setIntentFilter)}>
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

          <Select value={subredditFilter} onValueChange={handleFilterChange(setSubredditFilter)}>
            <SelectTrigger className="w-48 h-8 text-xs">
              <SelectValue placeholder="Community" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All communities</SelectItem>
              {communities.map(c => (
                <SelectItem key={c.subreddit} value={c.subreddit}>
                  r/{c.subreddit} ({c.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-40 w-full" />)}
          </div>
        ) : opportunities.length === 0 ? (
          <div className="text-center py-24 space-y-3">
            <div className="text-3xl">📭</div>
            <p className="text-muted-foreground text-sm">No opportunities found with current filters.</p>
            {statusFilter !== 'all' && (
              <Button variant="ghost" size="sm" onClick={() => setStatusFilter('all')}>
                Clear filter
              </Button>
            )}
          </div>
        ) : groupedOpportunities ? (
          <div className="space-y-6">
            {groupedOpportunities.map(([subreddit, opps]) => (
              <div key={subreddit}>
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="secondary" className="text-xs font-medium">r/{subreddit}</Badge>
                  <Separator className="flex-1" />
                  <span className="text-xs text-muted-foreground">{opps.length} result{opps.length !== 1 ? 's' : ''}</span>
                </div>
                <div className="space-y-3">
                  {opps.map(opp => (
                    <OpportunityCard key={opp._id} opportunity={opp} projectId={projectId} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {opportunities.map(opp => (
              <OpportunityCard key={opp._id} opportunity={opp} projectId={projectId} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {total > LIMIT && (
          <div className="flex items-center justify-center gap-3 mt-8">
            <Button
              variant="ghost"
              size="sm"
              disabled={skip === 0}
              onClick={() => setSkip(Math.max(0, skip - LIMIT))}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              {skip + 1}–{Math.min(skip + LIMIT, total)} of {total}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={skip + LIMIT >= total}
              onClick={() => setSkip(skip + LIMIT)}
            >
              Next
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

function OpportunityCard({ opportunity: opp, projectId }: { opportunity: Opportunity; projectId?: string }) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);

  const statusMutation = useMutation({
    mutationFn: (status: string) => api.updateOpportunityStatus(opp._id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    },
    onError: () => toast.error('Failed to update'),
  });

  const score = opp.score ?? 0;
  const scoreColor = score >= 7 ? 'text-accent' : score >= 4 ? 'text-warning' : 'text-muted-foreground';

  // Recency badge based on postedAt (original Reddit time) or createdAt
  const postDate = opp.postedAt ? new Date(opp.postedAt) : opp.createdAt ? new Date(opp.createdAt) : null;
  const hoursAgo = postDate ? differenceInHours(new Date(), postDate) : null;
  const recencyBadge = hoursAgo !== null && hoursAgo < 24
    ? { label: 'Fresh', className: 'bg-success/20 text-success border-success/40' }
    : hoursAgo !== null && hoursAgo < 72
      ? { label: 'Recent', className: 'bg-primary/20 text-primary border-primary/40' }
      : null;

  const isHandled = opp.status === 'replied' || opp.status === 'ignored';

  return (
    <Card className={`border-border bg-card transition-colors ${isHandled ? 'opacity-60' : opp.status !== 'pending' ? 'opacity-85' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Score */}
          <div className={`text-lg font-bold tabular-nums w-8 text-center flex-shrink-0 mt-0.5 ${scoreColor}`}>
            {score}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            {/* Meta */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={`text-xs border ${INTENT_BADGE[opp.intentStrength]}`} variant="outline">
                {opp.intentStrength === 'high' && <Flame className="h-3 w-3 mr-1" />}
                {opp.intentStrength} intent
              </Badge>
              {recencyBadge && (
                <Badge className={`text-xs border ${recencyBadge.className}`} variant="outline">
                  <Clock className="h-3 w-3 mr-1" />
                  {recencyBadge.label}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">r/{opp.subreddit}</span>
              <span className="text-xs text-muted-foreground">u/{opp.author}</span>
              <span className="text-xs text-muted-foreground">
                {postDate && formatDistanceToNow(postDate, { addSuffix: true })}
              </span>
              {opp.status !== 'pending' && (
                <Badge
                  variant="secondary"
                  className={`text-xs capitalize ${opp.status === 'replied' ? 'bg-primary/20 text-primary' : ''}`}
                >
                  {opp.status}
                </Badge>
              )}
            </div>

            {/* Post title */}
            {opp.postTitle && (
              <p className="text-sm font-medium text-foreground line-clamp-2">{opp.postTitle}</p>
            )}

            {/* Text excerpt */}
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

            {/* AI insights */}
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

            {/* Actions */}
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                {STATUS_ACTIONS.map(action => (
                  <Button
                    key={action.value}
                    variant="ghost"
                    size="sm"
                    className={`h-7 text-xs gap-1 ${action.className} ${opp.status === action.value ? 'bg-current/10 ring-1 ring-current/20' : ''}`}
                    disabled={statusMutation.isPending}
                    onClick={() => statusMutation.mutate(action.value)}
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
                className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors px-2 py-1 rounded-md hover:bg-primary/10"
                onClick={e => e.stopPropagation()}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open on Reddit
              </a>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
