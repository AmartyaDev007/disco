import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { currentUserOptions } from '../lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useLogout } from '../lib/auth';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/_protectedLayout')({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.query(currentUserOptions);
    if (!user) {
      throw redirect({
        to: '/login',
        search: {
          // Remember where the user was trying to go
          redirect: location.href,
        },
      });
    }
    // this merges the user to context, for type inference and injecting potential dependents
    return { user };
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { data: user } = useQuery(currentUserOptions);
  const {
    mutate: logout,
    isPending: isLoggingOut,
    error: logoutError,
  } = useLogout();
  return (
    <div>
      {user && (
        <>
          {logoutError && (
            <span role="alert" className="text-destructive">
              {logoutError.message}
            </span>
          )}
          <span>{user.username}</span>
          <Button
            variant="outline"
            disabled={isLoggingOut}
            onClick={() => logout()}
          >
            {isLoggingOut ? 'Logging out…' : 'Log out'}
          </Button>
        </>
      )}
      <Outlet />
    </div>
  );
}
