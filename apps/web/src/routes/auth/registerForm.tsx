import { createFileRoute } from '@tanstack/react-router';
import { AuthForm } from '@/components/auth-form';

export const Route = createFileRoute('/_authLayout/register')({
  component: () => <AuthForm action="register" />,
});
