import { index, rootRoute, route, layout } from '@tanstack/virtual-file-routes';

export const routes = rootRoute('root.tsx', [
  layout('authLayout.tsx', [
    route('/login', 'auth/loginForm.tsx'),
    route('/register', 'auth/registerForm.tsx')
  ]), 
  layout('protectedLayout.tsx', [index('message.tsx')]),
]);
