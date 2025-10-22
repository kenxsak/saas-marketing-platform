
"use client"; // Mark as client component because of useEffect and useState

import { useEffect, useState, useCallback } from 'react';
import PageTitle from '@/components/ui/page-title';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, MailCheck, Bot, BarChart2, Loader2, ArrowRight, TrendingUp, Handshake, Brain, Briefcase, Zap, DollarSign, AlertTriangle, Sparkles } from 'lucide-react';
import Link from 'next/link';
import StatCard from '@/components/dashboard/stat-card';
import RecentActivityItem, { type RecentActivityItemProps } from '@/components/dashboard/recent-activity-item';
import PerformanceChart from '@/components/dashboard/performance-chart'; // Import the new chart
import { fetchBrevoCampaignSummaryAction, type FetchBrevoCampaignSummaryActionResponse } from '@/actions/brevo-campaigns';
import { fetchTwilioSmsSummaryAction, type FetchTwilioSmsSummaryActionResponse } from '@/actions/twilio-actions';
import { getCompanyAIAnalyticsAction, getCompanyHistoricalUsageAction, type CompanyAIAnalytics } from '@/app/actions/company-ai-analytics-actions';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle as AlertTitleComponent } from "@/components/ui/alert";
import { getStoredLeads, getStoredEmailCampaigns, type Lead, type EmailCampaign } from '@/lib/mock-data';
import { getRecentActivities } from '@/lib/activity-log';
import { format, formatDistanceToNow, differenceInDays } from 'date-fns';
import { useAuth } from '@/hooks/use-auth';
import SuperAdminDashboard from '@/components/admin/superadmin-dashboard';
import { Progress } from '@/components/ui/progress';

interface BrevoSummaryState {
  isLoading: boolean;
  data: FetchBrevoCampaignSummaryActionResponse | null;
  error?: string | null;
}

interface TwilioSummaryState {
  isLoading: boolean;
  data: FetchTwilioSmsSummaryActionResponse | null;
  error?: string | null;
}

export interface MonthlyData {
  name: string; // e.g., "Jan", "Feb"
  leads: number;
  emails: number;
}


export default function DashboardPage() {
  const { toast } = useToast();
  const { appUser, company, isSuperAdmin, isAdmin } = useAuth();
  const [brevoSummary, setBrevoSummary] = useState<BrevoSummaryState>({ isLoading: true, data: null, error: null });
  const [twilioSummary, setTwilioSummary] = useState<TwilioSummaryState>({ isLoading: true, data: null, error: null });
  const [aiAnalytics, setAiAnalytics] = useState<CompanyAIAnalytics | null>(null);
  const [aiHistoricalData, setAiHistoricalData] = useState<Array<{ month: string; operations: number; creditsUsed: number; creditsLimit: number; cost: number }>>([]);
  const [localLeads, setLocalLeads] = useState<Lead[]>([]);
  const [chartData, setChartData] = useState<MonthlyData[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivityItemProps[]>([]);
  const [isLoading, setIsLoading] = useState(true);


  const loadDashboardData = useCallback(async () => {
        setIsLoading(true);
        if (!appUser?.companyId || !company) {
             console.warn("Dashboard loading skipped: No user, companyId or company data");
             setIsLoading(false);
             return;
        }

        const apiKeys = company.apiKeys || {};
        const brevoKey = apiKeys.brevo?.apiKey;
        const twilioSid = apiKeys.twilio?.accountSid;
        const twilioAuthToken = apiKeys.twilio?.authToken;

        // Fetch Brevo Summary
        setBrevoSummary(prev => ({ ...prev, isLoading: true }));
        if (brevoKey) {
            fetchBrevoCampaignSummaryAction(brevoKey).then(brevoData => {
                setBrevoSummary({ isLoading: false, data: brevoData, error: brevoData.success ? null : brevoData.error });
            }).catch(e => {
                setBrevoSummary({ isLoading: false, data: null, error: e.message || "Failed to fetch Brevo summary." });
            });
        } else {
             setBrevoSummary({ isLoading: false, data: null, error: "Brevo API Key not configured in Settings." });
        }
        
        // Fetch Twilio Summary
        setTwilioSummary(prev => ({ ...prev, isLoading: true }));
        if (twilioSid && twilioAuthToken) {
            fetchTwilioSmsSummaryAction(twilioSid, twilioAuthToken).then(twilioData => {
                setTwilioSummary({ isLoading: false, data: twilioData, error: twilioData.success ? null : twilioData.error });
            }).catch(e => {
                setTwilioSummary({ isLoading: false, data: null, error: e.message || "Failed to fetch Twilio summary." });
            });
        } else {
            setTwilioSummary({ isLoading: false, data: null, error: "Twilio credentials not configured in Settings." });
        }

        // Fetch AI Analytics
        try {
            const aiAnalyticsResult = await getCompanyAIAnalyticsAction(appUser.companyId);
            if (aiAnalyticsResult.success && aiAnalyticsResult.data) {
                setAiAnalytics(aiAnalyticsResult.data);
            }

            const aiHistoryResult = await getCompanyHistoricalUsageAction(appUser.companyId, 6);
            if (aiHistoryResult.success && aiHistoryResult.data) {
                setAiHistoricalData(aiHistoryResult.data);
            }
        } catch (error) {
            console.error('Error loading AI analytics:', error);
        }
        
        // Process Local Data for Chart and Stats
        const leads = await getStoredLeads(appUser.companyId);
        setLocalLeads(leads);
        const campaigns = await getStoredEmailCampaigns(appUser.companyId);

        const monthlyDataMap = new Map<string, { name: string; leads: number; emails: number }>();
        
        leads.forEach(lead => {
            const leadDate = lead.createdAt?.toDate ? lead.createdAt.toDate() : null;
            if (leadDate) {
                try {
                    const monthKey = format(leadDate, 'yyyy-MM');
                    const monthName = format(leadDate, 'MMM');
                    if (!monthlyDataMap.has(monthKey)) {
                        monthlyDataMap.set(monthKey, { name: monthName, leads: 0, emails: 0 });
                    }
                    monthlyDataMap.get(monthKey)!.leads++;
                } catch(e) {
                    console.error("Error formatting lead date:", e);
                }
            }
        });

        campaigns.forEach(campaign => {
             const sentDate = campaign.sentDate?.toDate ? campaign.sentDate.toDate() : null;
             if (sentDate && (campaign.status === 'Sent' || campaign.status === 'Sent via Brevo')) {
                try {
                    const monthKey = format(sentDate, 'yyyy-MM');
                    const monthName = format(sentDate, 'MMM');
                    if (!monthlyDataMap.has(monthKey)) {
                        monthlyDataMap.set(monthKey, { name: monthName, leads: 0, emails: 0 });
                    }
                    monthlyDataMap.get(monthKey)!.emails++;
                } catch(e) {
                    console.error("Error formatting campaign date:", e);
                }
            }
        });

        const sortedData = Array.from(monthlyDataMap.entries())
            .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
            .map(([, value]) => value);
        setChartData(sortedData);

        // Load recent activities
        const activities = await getRecentActivities(appUser.companyId, 5);
        setRecentActivities(activities);
        setIsLoading(false);
    }, [appUser, company]);

  useEffect(() => {
    if(appUser && company) {
        loadDashboardData();
    }
  }, [appUser, company, loadDashboardData]);

  if (isSuperAdmin) {
    return <SuperAdminDashboard />;
  }
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const RenewalAlert = () => {
      if (!company || !company.planExpiresAt) return null;
      const daysLeft = differenceInDays(new Date(company.planExpiresAt), new Date());
      const isYearly = company.billingCycle === 'yearly';
      
      let showAlert = false;
      let alertMessage = "";
      if (daysLeft < 0) {
          showAlert = true;
          alertMessage = `Your plan expired ${formatDistanceToNow(new Date(company.planExpiresAt), { addSuffix: true })}. Please renew to continue service.`;
      } else if (isYearly && daysLeft <= 30) {
          showAlert = true;
          alertMessage = `Your yearly plan will renew in ${daysLeft} days. Manage your subscription in settings.`;
      } else if (!isYearly && daysLeft <= 7) {
          showAlert = true;
          alertMessage = `Your monthly plan will renew in ${daysLeft} days.`;
      }

      if (!showAlert) return null;

      return (
        <Alert variant={daysLeft < 0 ? "destructive" : "default"} className="border-yellow-400 bg-yellow-50 dark:bg-yellow-900/30">
            <AlertTitleComponent className="font-semibold text-yellow-800 dark:text-yellow-300 flex items-center gap-2"><TrendingUp className="h-5 w-5 !text-yellow-600 dark:!text-yellow-400"/>Subscription Notice</AlertTitleComponent>
            <AlertDescription className="text-sm text-yellow-700 dark:text-yellow-400">
                {alertMessage}
                <Link href="/settings?tab=billing" className="font-medium underline ml-2">Go to Billing</Link>
            </AlertDescription>
        </Alert>
      );
  };

  const AIQuotaAlert = () => {
      if (!aiAnalytics) return null;
      
      const { currentMonth } = aiAnalytics;
      const usagePercent = (currentMonth.creditsUsed / currentMonth.creditsLimit) * 100;
      const quotaExceeded = currentMonth.quotaExceeded;
      const approaching = usagePercent >= 80 && !quotaExceeded;
      
      if (!quotaExceeded && !approaching) return null;

      let alertVariant: "destructive" | "default" = "default";
      let alertTitle = "";
      let alertMessage = "";
      let icon = AlertTriangle;

      if (quotaExceeded) {
          alertVariant = "destructive";
          alertTitle = "AI Credits Limit Reached";
          alertMessage = `You've used all ${currentMonth.creditsLimit.toLocaleString()} AI credits for this month. AI features are temporarily paused until your credits reset on ${currentMonth.resetDate}.`;
          icon = AlertTriangle;
      } else if (approaching) {
          alertTitle = "AI Credits Running Low";
          alertMessage = `You've used ${currentMonth.creditsUsed.toLocaleString()} of ${currentMonth.creditsLimit.toLocaleString()} AI credits (${usagePercent.toFixed(0)}%). Consider upgrading your plan or adding your own API key to avoid interruptions.`;
          icon = Zap;
      }

      return (
        <Alert variant={alertVariant} className={quotaExceeded ? "border-red-400 bg-red-50 dark:bg-red-900/30" : "border-orange-400 bg-orange-50 dark:bg-orange-900/30"}>
            <AlertTitleComponent className={`font-semibold flex items-center gap-2 ${quotaExceeded ? 'text-red-800 dark:text-red-300' : 'text-orange-800 dark:text-orange-300'}`}>
                {icon === AlertTriangle ? <AlertTriangle className={`h-5 w-5 ${quotaExceeded ? '!text-red-600 dark:!text-red-400' : '!text-orange-600 dark:!text-orange-400'}`} /> : <Zap className="h-5 w-5 !text-orange-600 dark:!text-orange-400" />}
                {alertTitle}
            </AlertTitleComponent>
            <AlertDescription className={`text-sm ${quotaExceeded ? 'text-red-700 dark:text-red-400' : 'text-orange-700 dark:text-orange-400'}`}>
                {alertMessage}
                {quotaExceeded ? (
                    <Link href="/settings?tab=billing" className="font-medium underline ml-2">Upgrade Plan</Link>
                ) : (
                    <>
                        <Link href="/ai-usage" className="font-medium underline ml-2">View Details</Link>
                        {aiAnalytics.recommendations.some(r => r.type === 'api_key') && (
                            <Link href="/settings?tab=integrations" className="font-medium underline ml-2">Add Your API Key</Link>
                        )}
                    </>
                )}
            </AlertDescription>
        </Alert>
      );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-gradient-to-r from-primary/10 via-background to-background border border-primary/20 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Welcome back, {appUser?.name?.split(' ')[0] || appUser?.email}!</h1>
            <p className="text-muted-foreground mt-1">Here's your business at a glance. Ready to grow?</p>
          </div>
          <Button asChild>
            <Link href="/ai-assistant">
              <Brain className="mr-2 h-4 w-4" /> Get Your AI Strategy Plan
            </Link>
          </Button>
        </div>
      </div>
      
      <RenewalAlert />
      <AIQuotaAlert />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Leads" value={localLeads.length.toLocaleString()} icon={Users} change="" period="from local storage" />
        
        {aiAnalytics ? (
          <StatCard 
            title="AI Credits Used" 
            value={`${aiAnalytics.currentMonth.creditsUsed.toLocaleString()} / ${aiAnalytics.currentMonth.creditsLimit.toLocaleString()}`} 
            icon={Sparkles} 
            change={`${((aiAnalytics.currentMonth.creditsUsed / (aiAnalytics.currentMonth.creditsLimit || 1)) * 100).toFixed(0)}% used`}
            negativeChange={aiAnalytics.currentMonth.creditsUsed / (aiAnalytics.currentMonth.creditsLimit || 1) > 0.8}
            period="this month" 
          />
        ) : (
          <StatCard title="AI Credits" value={<Loader2 className="h-6 w-6 animate-spin" />} change="" icon={Sparkles} />
        )}

        {brevoSummary.isLoading ? (
          <StatCard title="Brevo Campaigns" value={<Loader2 className="h-6 w-6 animate-spin" />} change="" icon={MailCheck} />
        ) : brevoSummary.data?.success ? (
          <StatCard title="Brevo Campaigns Sent" value={brevoSummary.data.sentCampaigns?.toLocaleString() || '0'} change="" icon={MailCheck} period="Total from Brevo" />
        ) : (
          <StatCard title="Brevo Stats" value="N/A" icon={MailCheck} change="Add API Key" negativeChange period="(in Settings)" />
        )}
        
        {twilioSummary.isLoading ? (
          <StatCard title="Twilio SMS Sent" value={<Loader2 className="h-6 w-6 animate-spin" />} change="" icon={Briefcase} />
        ) : twilioSummary.data?.success ? (
          <StatCard title="Twilio SMS Sent" value={twilioSummary.data.smsSentLast7Days?.toLocaleString() || '0'} change="" icon={Briefcase} period="Last 7 days" />
        ) : (
          <StatCard title="Twilio Stats" value="N/A" icon={Briefcase} change="Connect Twilio API" negativeChange period="(in Settings)" />
        )}
      </div>

      {aiAnalytics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              AI Usage Summary
            </CardTitle>
            <CardDescription>Your AI usage and cost breakdown for this month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Credits Used</span>
                  <span className="font-medium">{aiAnalytics.currentMonth.creditsUsed.toLocaleString()} / {aiAnalytics.currentMonth.creditsLimit.toLocaleString()}</span>
                </div>
                <Progress value={(aiAnalytics.currentMonth.creditsUsed / (aiAnalytics.currentMonth.creditsLimit || 1)) * 100} className="h-2" />
              </div>
              
              <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                <div>
                  <p className="text-xs text-muted-foreground">Text Gen</p>
                  <p className="text-lg font-semibold">{aiAnalytics.breakdown.textGeneration?.calls || 0}</p>
                  <p className="text-xs text-muted-foreground">{((aiAnalytics.breakdown.textGeneration?.tokens || 0) / 1000).toFixed(1)}k tokens</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Images</p>
                  <p className="text-lg font-semibold">{aiAnalytics.breakdown.imageGeneration?.images || 0}</p>
                  <p className="text-xs text-muted-foreground">generated</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">TTS</p>
                  <p className="text-lg font-semibold">{aiAnalytics.breakdown.textToSpeech?.calls || 0}</p>
                  <p className="text-xs text-muted-foreground">{((aiAnalytics.breakdown.textToSpeech?.characters || 0) / 1000).toFixed(1)}k chars</p>
                </div>
              </div>

              {aiAnalytics.apiKeyInfo.usingOwnKey && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 mt-4">
                  <p className="text-sm text-green-800 dark:text-green-300 flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Using your own API key - No platform fees
                  </p>
                </div>
              )}

              {!aiAnalytics.apiKeyInfo.usingOwnKey && aiAnalytics.apiKeyInfo.savingsIfOwnKey && aiAnalytics.apiKeyInfo.savingsIfOwnKey > 5 && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mt-4">
                  <p className="text-sm text-blue-800 dark:text-blue-300">
                    💡 Save ${aiAnalytics.apiKeyInfo.savingsIfOwnKey.toFixed(2)}/month by adding your own API key
                  </p>
                </div>
              )}

              <Button asChild className="w-full mt-4" variant="outline">
                <Link href="/ai-usage">
                  View Detailed Analytics
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Performance Overview</CardTitle>
            <CardDescription>Monthly new leads and sent email campaigns from local data.</CardDescription>
          </CardHeader>
          <CardContent>
            <PerformanceChart data={chartData} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest updates across your OmniFlow platform.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivities.length > 0 ? (
              <ul className="space-y-4">
                  {recentActivities.map((activity, index) => (
                  <RecentActivityItem key={index} description={activity.description} time={activity.time} type={activity.type} />
                  ))}
              </ul>
             ) : (
              <p className="text-muted-foreground text-center py-4">No recent activities to display.</p>
             )}
          </CardContent>
        </Card>
      </div>

      {aiHistoricalData && aiHistoricalData.length > 0 && (
        <Card className="lg:col-span-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart2 className="h-5 w-5 text-primary" />
              AI Usage Trends
            </CardTitle>
            <CardDescription>Your AI credit usage over the last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <div className="grid grid-cols-6 gap-2 h-full">
                {aiHistoricalData.map((monthData, index) => {
                  const monthName = format(new Date(monthData.month + '-01'), 'MMM');
                  const creditsLimit = monthData.creditsLimit || 1;
                  const usagePercent = (monthData.creditsUsed / creditsLimit) * 100;
                  
                  const isExceeded = monthData.creditsUsed > creditsLimit;
                  const isHighUsage = usagePercent > 80 && !isExceeded;
                  
                  const barColor = isExceeded ? 'bg-red-500' : 
                                   isHighUsage ? 'bg-orange-500' : 
                                   'bg-primary';
                  
                  const barHeight = Math.min(usagePercent, 100);
                  
                  return (
                    <div key={index} className="flex flex-col items-center justify-end h-full">
                      <div className="flex-1 flex items-end w-full">
                        <div 
                          className={`w-full rounded-t-lg transition-all ${barColor}`}
                          style={{ height: `${barHeight}%` }}
                          title={`${monthData.creditsUsed.toLocaleString()} / ${creditsLimit.toLocaleString()} credits${isExceeded ? ' (EXCEEDED)' : ''}`}
                        />
                      </div>
                      <div className="text-xs text-muted-foreground mt-2">{monthName}</div>
                      <div className={`text-xs font-medium ${isExceeded ? 'text-red-600 dark:text-red-400' : ''}`}>
                        {monthData.creditsUsed.toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between items-center mt-4 pt-4 border-t">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-primary"></div>
                    <span className="text-xs text-muted-foreground">Normal Usage</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-orange-500"></div>
                    <span className="text-xs text-muted-foreground">High Usage (&gt;80%)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-red-500"></div>
                    <span className="text-xs text-muted-foreground">Exceeded Limit</span>
                  </div>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/ai-usage">
                    View Full Report
                    <ArrowRight className="ml-1 h-3 w-3" />
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
