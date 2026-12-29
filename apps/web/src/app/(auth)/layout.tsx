import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In — doc-ai-pilot',
  description: 'Sign in or register for your Enterprise Knowledge & Document Workspace.',
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
