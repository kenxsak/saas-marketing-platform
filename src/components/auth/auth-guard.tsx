
"use client";

import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { Loader2, ShieldAlert } from 'lucide-react';
import { getCompany } from '@/lib/saas-data';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';

const protectedRoutes = ['/', '/crm', '/ai-assistant', '/email-marketing', '/sms-marketing', '/whatsapp-marketing', '/social-media', '/ai-ads-manager', '/settings', '/team-management', '/tasks'];
const authRoutes = ['/login', '/signup'];

const PausedAccountScreen = () => {
    const { logout, impersonatingUser, stopImpersonation } = useAuth();
    const router = useRouter();

    const handleAction = async () => {
        if (impersonatingUser) {
            await stopImpersonation();
        } else {
            await logout();
            router.push('/login');
        }
    };
    
    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <CardTitle className="flex flex-col items-center gap-2 text-xl">
                        <ShieldAlert className="h-10 w-10 text-destructive" />
                        Account Paused
                    </CardTitle>
                    <CardDescription>
                        {impersonatingUser 
                            ? "This account is currently paused. You are viewing this as a superadmin."
                            : "Your access to the OmniFlow dashboard is currently suspended."
                        }
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        {impersonatingUser 
                            ? "You can return to your dashboard or contact the administrator if needed."
                            : "This is likely due to a subscription issue. Please contact your administrator or support to reactivate your account."
                        }
                    </p>
                </CardContent>
                <CardFooter className="flex-col gap-3">
                     <Button onClick={handleAction} size="lg">
                        {impersonatingUser ? "Return to Superadmin" : "Logout"}
                    </Button>
                    {!impersonatingUser && (
                        <Button asChild variant="secondary"><a href="mailto:support@omniflow.example.com">Contact Support</a></Button>
                    )}
                </CardFooter>
            </Card>
        </div>
    );
};

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { appUser, loading, impersonatingUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [companyStatus, setCompanyStatus] = useState<'loading' | 'active' | 'paused'>('loading');

  useEffect(() => {
    if (loading) return; 

    const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route) && (route !== '/' || pathname === '/'));
    const isAuthRoute = authRoutes.includes(pathname);

    if (!appUser && isProtectedRoute) {
      router.push('/login');
    }

    if (appUser && isAuthRoute) {
      router.push('/');
    }
  }, [appUser, loading, router, pathname]);
  
  useEffect(() => {
      const checkCompanyStatus = async () => {
          if (appUser?.companyId) {
              setCompanyStatus('loading');
              const userCompany = await getCompany(appUser.companyId);
              setCompanyStatus(userCompany?.status || 'paused');
          } else if (appUser && !appUser.companyId) {
              setCompanyStatus('paused'); // A user without a company is considered invalid/paused
          }
      };
      if (!loading && appUser) {
          checkCompanyStatus();
      } else if (!loading && !appUser) {
          setCompanyStatus('active'); // Not logged in, so no company to be paused
      }
  }, [appUser, loading]);

  if (loading || (appUser && companyStatus === 'loading')) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route) && (route !== '/' || pathname === '/'));
  
  if (appUser && isProtectedRoute) {
    if (companyStatus === 'paused') {
        return <PausedAccountScreen />;
    }
    return <AppShell>{children}</AppShell>;
  }
  
  return <>{children}</>;
}
