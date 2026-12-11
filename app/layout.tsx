import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Inter, Calistoga } from 'next/font/google';
import { AuthProvider } from './context/AuthContext';

import { headers } from 'next/headers';
import { TenantProvider } from './context/TenantContext';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const calistoga = Calistoga({ weight: '400', subsets: ['latin'], variable: '--font-calistoga' });

async function getTenantData() {
  const headersList = headers();
  const subdomain = (await headersList).get('x-tenant-subdomain');

  if (!subdomain) return null;

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/tenants/resolve?subdomain=${subdomain}`, {
      cache: 'no-store' // Disable cache for debugging
    });
    if (!response.ok) return null;
    return response.json();
  } catch (error) {
    console.error('Error fetching tenant data:', error);
    return null;
  }
}

export const metadata: Metadata = {
  title: 'Coop | Modern Collective Finance',
  description: 'The definitive operating system for modern cooperatives. Experience collective finance engineered for growth and transparency.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#0f172a',
};

import { ThemeProvider } from './context/ThemeContext';

// ... imports

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const headersList = headers();
  const subdomain = (await headersList).get('x-tenant-subdomain');
  const tenant = await getTenantData();

  // If we are on a subdomain but no tenant was found, show a 404/Error page
  if (subdomain && !tenant) {
    return (
      <html lang="en" suppressHydrationWarning>
        <body className="bg-[#050505] text-white flex items-center justify-center min-h-screen">
          <div className="text-center p-8 glass-card rounded-3xl border border-white/10 max-w-md">
            <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl font-bold">!</span>
            </div>
            <h1 className="text-2xl font-bold mb-4">Cooperative Not Found</h1>
            <p className="text-white/50 mb-8">
              The society <span className="text-white font-mono font-bold">&quot;{subdomain}&quot;</span> does not exist or has been deactivated.
            </p>
            <a href="/" className="btn-primary inline-flex">
              Return to Landing Page
            </a>
          </div>
        </body>
      </html>
    );
  }

  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`dark ${inter.variable} ${calistoga.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('theme')==='light'){var r=document.documentElement;r.classList.remove('dark');r.setAttribute('data-theme','light');}}catch(e){}`,
          }}
        />
      </head>
      <body className="font-sans antialiased min-h-[100dvh] transition-colors duration-200">
        <ThemeProvider>
          <TenantProvider initialTenant={tenant || undefined}>
            <AuthProvider>
              <Toaster
                position="top-center"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: 'var(--surface-color)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '1rem',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                  },
                }}
              />
              {children}
            </AuthProvider>
          </TenantProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
