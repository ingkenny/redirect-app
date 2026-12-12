import { EventShell } from '@/components/layout/EventShell';

export default async function EventLayout({ children, params }: LayoutProps<'/events/[slug]'>) {
  const { slug } = await params;
  return <EventShell slug={slug}>{children}</EventShell>;
}
