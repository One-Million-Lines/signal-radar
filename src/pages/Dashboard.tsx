import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '@/services/apiClient';
import AppHeader from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { PlusCircle, Layers, Flame, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { Project } from '@/types';

export default function Dashboard() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: api.getProjects,
  });

  const projects = data?.projects ?? [];

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Projects</h1>
            <p className="text-sm text-muted-foreground mt-1">Each project is a product you're tracking signals for.</p>
          </div>
          <Button onClick={() => navigate('/project/new')} className="gap-2">
            <PlusCircle className="h-4 w-4" />
            New project
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="border-border">
                <CardHeader>
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48 mt-1" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-24 space-y-4">
            <div className="text-4xl">📡</div>
            <p className="text-muted-foreground">No projects yet. Create one to start discovering signals.</p>
            <Button onClick={() => navigate('/project/new')}>Create your first project</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project: Project) => (
              <ProjectCard
                key={project._id}
                project={project}
                onClick={() => navigate(`/project/${project._id}`)}
                onFeed={() => navigate(`/project/${project._id}/feed`)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function ProjectCard({ project, onClick, onFeed }: { project: Project; onClick: () => void; onFeed: () => void }) {
  const stats = project.stats;
  return (
    <Card
      className="border-border bg-card hover:border-primary/40 transition-colors cursor-pointer group"
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
          {project.name}
        </CardTitle>
        <p className="text-sm text-muted-foreground line-clamp-2">{project.description}</p>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
          {stats && (
            <>
              <span className="flex items-center gap-1">
                <Layers className="h-3.5 w-3.5" />
                {stats.totalOpportunities} total
              </span>
              <span className="flex items-center gap-1 text-accent">
                <Flame className="h-3.5 w-3.5" />
                {stats.highIntent} high intent
              </span>
              {stats.pending > 0 && (
                <Badge variant="secondary" className="text-xs px-1.5">
                  {stats.pending} pending
                </Badge>
              )}
            </>
          )}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
          </span>
          <Button
            size="sm"
            variant="secondary"
            className="text-xs h-7"
            onClick={e => { e.stopPropagation(); onFeed(); }}
          >
            Review feed
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
