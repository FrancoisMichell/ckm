import { createFileRoute, redirect } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getAccessToken } from '@/api/client';

export const Route = createFileRoute('/login')({
  beforeLoad() {
    if (getAccessToken()) {
      throw redirect({ to: '/' });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const { t } = useTranslation('auth');
  return (
    <div>
      <h1>{t('login.title')}</h1>
    </div>
  );
}
