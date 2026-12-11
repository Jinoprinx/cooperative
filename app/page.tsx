'use client';

import { useUser } from '@/app/hooks/useUser';
import { useTenant } from '@/app/context/TenantContext';
import MainLanding from '@/app/components/landing/MainLanding';
import TenantLanding from '@/app/components/landing/TenantLanding';

export default function Home() {
  const { user } = useUser(false);
  const { tenant } = useTenant();

  const handleVisitMainSite = () => {
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const protocol = window.location.protocol;

    const parts = hostname.split('.');
    let parentHostname = '';

    if (hostname === 'localhost' || (parts.length > 1 && parts[parts.length - 1] === 'localhost')) {
      parentHostname = 'localhost';
    } else {
      // e.g. test.cooperatives.io -> cooperatives.io
      if (parts.length > 2) {
        parentHostname = parts.slice(1).join('.');
      } else {
        parentHostname = hostname;
      }
    }

    window.location.href = `${protocol}//${parentHostname}${port}`;
  };

  if (tenant) {
    return (
      <TenantLanding
        tenant={tenant}
        user={user}
        onVisitMainSite={handleVisitMainSite}
      />
    );
  }

  return <MainLanding user={user} />;
}
