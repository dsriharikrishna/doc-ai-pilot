'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

const createOrgSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters'),
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers, and hyphens only'),
});

type CreateOrgValues = z.infer<typeof createOrgSchema>;

export default function CreateOrgPage() {
  const router = useRouter();
  const { orgs, setOrgs, setActiveOrgId } = useAuthStore();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateOrgValues>({
    resolver: zodResolver(createOrgSchema),
  });

  const onSubmit = async (values: CreateOrgValues) => {
    try {
      const org = await apiFetch<{ id: string; name: string; slug: string }>(
        '/orgs',
        {
          method: 'POST',
          body: JSON.stringify(values),
        },
      );
      setOrgs([...orgs, { ...org, role: 'OWNER' }]);
      setActiveOrgId(org.id);
      toast.success(`Created ${org.name}`);
      router.push('/workspace');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to create organization',
      );
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Create Organization</h1>
        <p className="text-sm text-muted-foreground">
          Set up a new multi-tenant workspace for your company or team.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-lg border bg-card p-6"
      >
        <div className="space-y-1.5">
          <label htmlFor="orgName" className="text-sm font-medium">
            Organization Name
          </label>
          <Input
            id="orgName"
            placeholder="Acme Engineering"
            {...register('name', {
              onChange: (e) => {
                const slug = e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '-')
                  .replace(/^-|-$/g, '');
                setValue('slug', slug);
              },
            })}
          />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="orgSlug" className="text-sm font-medium">
            Workspace Slug
          </label>
          <Input id="orgSlug" placeholder="acme-engineering" {...register('slug')} />
          {errors.slug && (
            <p className="text-xs text-destructive">{errors.slug.message}</p>
          )}
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Creating...' : 'Create Organization'}
        </Button>
      </form>
    </div>
  );
}
