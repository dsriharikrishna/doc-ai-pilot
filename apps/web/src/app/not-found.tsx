import Link from 'next/link';
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
      <FileQuestion className="mb-3 h-10 w-10 text-muted-foreground" />
      <h1 className="text-2xl font-semibold">404 — Page Not Found</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        The document or workspace page you requested could not be found.
      </p>
      <Button className="mt-5" asChild>
        <Link href="/workspace">Back to Workspace</Link>
      </Button>
    </div>
  );
}
