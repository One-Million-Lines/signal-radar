import { useNavigate } from 'react-router-dom';
import PreviewHeader from '@/components/PreviewHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Layers, Flame, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { mockProjects } from '@/data/mockData';
import type { Project } from '@/types';

export default function PreviewDashboard() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen">
      <PreviewHeader />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Projects</h1>
            <p className="text-sm text-muted-foreground mt-1">Each project is a product you're tracking signals for.</p>
          </div>
          <Button disabled className="gap-2 opacity-50">
            <PlusCircle className="h-4 w-4" />
            New project
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mockProjects.map((project) => (
            <Card
              key={project._id}
              className="border-border bg-card hover:border-primary/40 transition-colors cursor-pointer group"
              onClick={() => navigate(`/preview/project/${project._id}`)}
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                  {project.name}
                </CardTitle>
                <p className="text-sm text-muted-foreground line-clamp-2">{project.description}</p>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
                  {project.stats && (
                    <>
                      <span className="flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" />
                        {project.stats.totalOpportunities} total
                      </span>
                      <span className="flex items-center gap-1 text-accent">
                        <Flame className="h-3.5 w-3.5" />
                        {project.stats.highIntent} high intent
                      </span>
                      {project.stats.pending > 0 && (
                        <Badge variant="secondary" className="text-xs px-1.5">
                          {project.stats.pending} pending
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
                    onClick={e => { e.stopPropagation(); navigate(`/preview/project/${project._id}/feed`); }}
                  >
                    Review feed
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
