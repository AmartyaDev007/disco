import type { SubmitEvent } from 'react';
import { newUserContract, type NewUser } from '@disco/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate } from '@tanstack/react-router';
import { Wrapper } from '@/components/primitives/wrapper';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Field,
  FieldError,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { currentUserOptions, useSignIn } from '@/lib/auth';

const { username, password } = newUserContract.shape;

export function AuthForm({ action }: { action: 'login' | 'register' }) {
  const { data: user, isPending: isCheckingSession } = useQuery(currentUserOptions);  
  const { mutate, isPending, error } = useSignIn(action);

  const isLogin = action === 'login';
  const title = isLogin ? 'Log In' : 'Register';
  const pendingLabel = isLogin ? 'Logging in…' : 'Registering…';

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutate({
      username: String(data.get('username') ?? ''),
      password: String(data.get('password') ?? ''),
    });
  }

  if (isCheckingSession) return null;
  if (user) return <Navigate to="/" replace />;

  return (
    <Wrapper>
      <div className="flex w-full justify-center py-12 md:py-24">
        <Card className="w-full max-w-sm px-6 py-12">
          <form onSubmit={handleSubmit}>
            <FieldSet disabled={isPending}>
              <FieldLegend className="font-bold">{title}</FieldLegend>
              {error && <FieldError>{error.message}</FieldError>}
              <Field>
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  name="username"
                  autoComplete="username"
                  minLength={username.minLength ?? undefined}
                  maxLength={username.maxLength ?? undefined}
                  required
                />
              </Field>
              <Field>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  minLength={password.minLength ?? undefined}
                  maxLength={password.maxLength ?? undefined}
                  required
                />
              </Field>
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? pendingLabel : title}
              </Button>
            </FieldSet>
          </form>
          <p className="mx-auto text-sm text-muted-foreground">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <Link
              to={isLogin ? '/register' : '/login'}
              className="text-primary underline"
            >
              {isLogin ? 'Register' : 'Log in'}
            </Link>
          </p>
        </Card>
      </div>
    </Wrapper>
  );
}
