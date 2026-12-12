// Central route constants so redirects stay consistent across layouts.
export const routes = {
  welcome: '/',
  login: '/(auth)/login',
  join: '/(auth)/join',
  crewHome: '/(crew)/now',
  // TODO: confirm the fan landing screen with Maria (the (fan) group has no index route).
  fanHome: '/(fan)/news',
} as const;
