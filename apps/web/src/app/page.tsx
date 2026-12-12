import { redirect } from 'next/navigation';
import { DEFAULT_EVENT_SLUG } from '@/lib/config';

// The event layout sends signed-out visitors to /login and back.
export default function Home() {
  redirect(`/events/${DEFAULT_EVENT_SLUG}`);
}
