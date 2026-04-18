export interface Project {
  _id: string;
  name: string;
  description: string;
  targetUser: string;
  coreProblem: string;
  subreddits: string[];
  createdAt: string;
  updatedAt: string;
  stats?: {
    totalOpportunities: number;
    highIntent: number;
    pending: number;
  };
}

export interface Signal {
  _id: string;
  projectId: string;
  phrase: string;
  group: 'problem' | 'alternative' | 'question';
  isActive: boolean;
  createdAt: string;
}

export interface Run {
  _id: string;
  projectId: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  triggeredBy: string;
  startedAt: string;
  completedAt?: string;
  stats: {
    fetched?: number;
    classified?: number;
    saved?: number;
    errors?: number;
    message?: string;
  };
}

export interface Opportunity {
  _id: string;
  runId: string;
  projectId: string;
  platform: string;
  postId: string;
  postTitle: string;
  text: string;
  author: string;
  subreddit: string;
  url: string;
  score: number;
  intentStrength: 'low' | 'med' | 'high';
  matchedSignals: string[];
  reasoning: string;
  suggestedAngle: string;
  status: 'pending' | 'relevant' | 'ignored' | 'saved' | 'replied';
  createdAt: string;
  postedAt?: string;
  projectName?: string;
}
