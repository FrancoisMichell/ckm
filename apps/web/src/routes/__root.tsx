import { createRootRouteWithContext, Outlet, redirect } from '@tanstack/react-router';
import { QueryClient } from '@tanstack/react-query';
import { AuthProvider } from '@/auth/AuthProvider';
import { getAccessToken } from '@/api/client';

export interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad({ location }) {
    const publicPaths = ['/login', '/smoke'];
    const isPublic = publicPaths.some((p) => location.pathname.startsWith(p));

    if (!isPublic && !getAccessToken()) {
      throw redirect({ to: '/login' });
    }
  },
  component: Root,
});

function Root() {
  return (
    <AuthProvider>
      <main>
        <Outlet />
      </main>
    </AuthProvider>
  );
}
