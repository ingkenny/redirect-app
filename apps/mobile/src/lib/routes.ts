// Central route constants so redirects stay consistent across layouts.
export const routes = {
  welcome: '/',
  login: '/(auth)/login',
  join: '/(auth)/join',
  seller: '/(auth)/seller',
  crewHome: '/crew/now',
  fanHome: '/fan/lineup',
} as const;
