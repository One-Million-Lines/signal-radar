import { useNavigate } from 'react-router-dom';
import { Radar, Eye } from 'lucide-react';

export default function PreviewHeader({ projectName, backTo }: { projectName?: string; backTo?: string }) {
  const navigate = useNavigate();

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/preview')}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <Radar className="h-5 w-5 text-primary" />
            <span className="font-semibold text-foreground text-sm">SignalRadar</span>
          </button>
          <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary border border-primary/30 px-2 py-0.5 rounded-full">
            <Eye className="h-3 w-3" /> Preview
          </span>
          {projectName && (
            <>
              <span className="text-muted-foreground text-sm">/</span>
              <span className="text-sm text-foreground">{projectName}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {backTo && (
            <button onClick={() => navigate(backTo)} className="text-sm text-muted-foreground hover:text-foreground">
              Back
            </button>
          )}
          <button onClick={() => navigate('/')} className="text-sm text-primary hover:underline ml-2">
            Sign in →
          </button>
        </div>
      </div>
    </header>
  );
}
