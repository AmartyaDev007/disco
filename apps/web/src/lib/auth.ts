import {
  userResponseContract,
  type NewUser,
  type UserResponse,
} from '@disco/contracts';
import {
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';

export const currentUserOptions = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: async ({ signal }) => {
    const response = await fetch('/api/auth/me', { signal, cache: 'no-store' });
    if (response.status === 401) return null;
    if (!response.ok) throw new Error('Could not check your session.');
    return userResponseContract.parse(await response.json());
  },
  staleTime: 30_000,
  retry: false,
});

async function setCurrentUser(
  queryClient: QueryClient,
  user: UserResponse | null,
) {
  // An older session lookup may still be in flight when the cookie changes.
  await queryClient.cancelQueries({ queryKey: currentUserOptions.queryKey });
  queryClient.setQueryData(currentUserOptions.queryKey, user);
}

const sessionMutationScope = { id: 'auth-session' };

export function useSignIn(action: 'login' | 'register') {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async (credentials: NewUser) => {
      const response = await fetch(`/api/auth/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });

      if (response.status === 401)
        throw new Error('Invalid username or password.');
      if (response.status === 409)
        throw new Error('That username is already taken.');
      if (!response.ok) {
        throw new Error(
          action === 'login' ? 'Could not log in.' : 'Could not register.',
        );
      }

      return userResponseContract.parse(await response.json());
    },
    scope: sessionMutationScope,
    gcTime: 0,
    onSuccess: async (user) => {
      setCurrentUser(queryClient, user);
      await router.navigate({ href: '/' });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok && response.status !== 401) {
        throw new Error('Could not log out.');
      }
    },
    scope: sessionMutationScope,
    onSuccess: async () => {
      setCurrentUser(queryClient, null);

      await router.navigate({ href: '/login' });
    },
  });
}
