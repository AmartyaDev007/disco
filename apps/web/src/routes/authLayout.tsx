import { createFileRoute, Outlet, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { currentUserOptions, useLogout } from '@/lib/auth';

export const Route = createFileRoute('/_authLayout')({
  component: AuthLayout,
});

function AuthLayout() {
  const {
    data: user,
    isPending: isCheckingSession,
    isError: sessionCheckFailed,
    isFetching: isFetchingSession,
    refetch,
  } = useQuery(currentUserOptions);

  return (
    <>
      <nav
        aria-label="Account"
        className="flex items-center justify-end gap-4 px-8 py-3 text-sm"
      >
        {isCheckingSession && <span role="status">Checking session…</span>}
        {user === undefined && sessionCheckFailed && (
          <>
            <span role="alert">Could not check your session.</span>
            <Button
              variant="outline"
              disabled={isFetchingSession}
              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </>
        )}
        {user === null && (
          <>
            <Link to="/login" className="underline">
              Log in
            </Link>
            <Link to="/register" className="underline">
              Register
            </Link>
          </>
        )}
      </nav>
      <Outlet />
    </>
  );
}
