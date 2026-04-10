import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <p className="text-4xl">404</p>
      <p className="text-muted-foreground">Page not found.</p>
      <Button onClick={() => navigate('/')}>Go home</Button>
    </div>
  );
}
