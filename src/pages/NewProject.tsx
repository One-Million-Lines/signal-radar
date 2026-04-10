import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/apiClient';
import AppHeader from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { toast } from 'sonner';

export default function NewProject() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: '',
    description: '',
    targetUser: '',
    coreProblem: '',
    subreddits: '',
  });

  const mutation = useMutation({
    mutationFn: (data: typeof form) =>
      api.createProject({
        ...data,
        subreddits: data.subreddits
          .split(',')
          .map(s => s.trim().replace(/^r\//, ''))
          .filter(Boolean),
      }),
    onSuccess: project => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project created');
      navigate(`/project/${project._id}`);
    },
    onError: () => toast.error('Failed to create project'),
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.description.trim()) return;
    mutation.mutate(form);
  }

  return (
    <div className="min-h-screen">
      <AppHeader backTo="/" backLabel="Dashboard" />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">New project</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Describe your product clearly — this is used to generate signals and classify opportunities.
          </p>
        </div>

        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-base">Product details</CardTitle>
            <CardDescription>Fill in as much detail as possible for better signal quality.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name">Product name *</Label>
                <Input
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Actor — inbox automation"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Short description *</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="e.g. AI assistant for inbox & follow-ups for busy professionals"
                  rows={3}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="targetUser">Target user</Label>
                <Input
                  id="targetUser"
                  name="targetUser"
                  value={form.targetUser}
                  onChange={handleChange}
                  placeholder="e.g. sales reps, startup founders, account managers"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="coreProblem">Core problem solved</Label>
                <Textarea
                  id="coreProblem"
                  name="coreProblem"
                  value={form.coreProblem}
                  onChange={handleChange}
                  placeholder="e.g. Email overload, missed follow-ups, slow response times"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subreddits">Subreddits to monitor</Label>
                <Input
                  id="subreddits"
                  name="subreddits"
                  value={form.subreddits}
                  onChange={handleChange}
                  placeholder="r/sales, r/entrepreneur, r/productivity (comma-separated)"
                />
                <p className="text-xs text-muted-foreground">You can add/edit these later.</p>
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={mutation.isPending || !form.name || !form.description}>
                  {mutation.isPending ? 'Creating…' : 'Create project'}
                </Button>
                <Button type="button" variant="ghost" onClick={() => navigate('/')}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
