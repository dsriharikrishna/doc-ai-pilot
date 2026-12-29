'use client';

import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
      <AlertTriangle className="mb-3 h-10 w-10 text-destructive" />
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {error.message || 'An unexpected application error occurred.'}
      </p>
      {error.digest && (
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          Reference ID: {error.digest}
        </p>
      )}
      <div className="mt-5 flex gap-2">
        <Button onClick={reset}>Retry</Button>
        <Button variant="outline" asChild>
          <Link href="/workspace">Back to Workspace</Link>
        </Button>
      </div>
    </div>
  );
}
