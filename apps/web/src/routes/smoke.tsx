import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { getAccessToken } from '@/api/client';
import { useTranslation } from 'react-i18next';
import type { AuthMeResponse } from '@ckm/contracts';

export const Route = createFileRoute('/smoke')({
  component: SmokePage,
});

function SmokePage() {
  const { t } = useTranslation('common');
  const isAuthenticated = Boolean(getAccessToken());

  const { data, isLoading } = useQuery<AuthMeResponse | null>({
    queryKey: ['smoke-me'],
    queryFn: async (): Promise<AuthMeResponse | null> => {
      const token = getAccessToken();
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'}/auth/me`,
        { headers: { Authorization: `Bearer ${token ?? ''}` } },
      );
      if (!response.ok) return null;
      return response.json() as Promise<AuthMeResponse>;
    },
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return <p>Not authenticated</p>;
  }

  if (isLoading) {
    return <p>{t('loading')}</p>;
  }

  return (
    <pre style={{ fontFamily: 'monospace', padding: '1rem' }}>
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}
