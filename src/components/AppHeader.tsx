import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Radar, PlusCircle, LogOut, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  projectName?: string;
  backTo?: string;
  backLabel?: string;
}

export default function AppHeader({ projectName, backTo, backLabel }: Props) {
  const { email, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <Radar className="h-5 w-5 text-primary" />
            <span className="font-semibold text-foreground text-sm">SignalRadar</span>
          </button>
          {projectName && (
            <>
              <span className="text-muted-foreground text-sm">/</span>
              <span className="text-sm text-foreground">{projectName}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {backTo && (
            <Button variant="ghost" size="sm" onClick={() => navigate(backTo)}>
              {backLabel || 'Back'}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/project/new')}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <PlusCircle className="h-4 w-4" />
            <span className="hidden sm:inline">New project</span>
          </Button>
          <div className="flex items-center gap-1.5 pl-2 border-l border-border">
            <span className="text-xs text-muted-foreground hidden sm:block">{email}</span>
            <Button variant="ghost" size="icon" onClick={toggleTheme} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={logout} title="Sign out">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
