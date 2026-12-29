import { AuthBootstrap } from '@/components/auth/auth-bootstrap';
import { WorkspaceShell } from '@/components/workspace/workspace-shell';

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthBootstrap>
      <WorkspaceShell>{children}</WorkspaceShell>
    </AuthBootstrap>
  );
}
