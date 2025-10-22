
"use client";

import PageTitle from '@/components/ui/page-title';
import { Button } from '@/components/ui/button';
import { PlusCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import TwilioSmsList from '@/components/sms/TwilioSmsList';
// import StatCard from '@/components/dashboard/stat-card'; // Placeholder for future stats

export default function SmsMarketingPage() {
  // const handleRefreshAll = () => {
  //   // This might trigger a refresh on the TwilioSmsList component if needed
  // };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <PageTitle title="SMS Management" description="Monitor your SMS communications via Twilio and send new messages." />
        <div className="flex gap-2">
          {/* <Button variant="outline" onClick={handleRefreshAll} title="Refresh all SMS data">
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh Page
          </Button> */}
          <Button asChild variant="accent">
            <Link href="/sms-marketing/send">
              <PlusCircle className="mr-2 h-4 w-4" /> Send New SMS
            </Link>
          </Button>
        </div>
      </div>

      {/* Placeholder for SMS stats - could be similar to email marketing stats */}
      {/* 
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total SMS Sent (Month)" value="--" change="" icon={MessageSquare} period="this month" />
        <StatCard title="Delivery Rate" value="--%" change="" icon={CheckCircle} period="this month" />
        <StatCard title="Failed/Undelivered" value="--" change="" icon={XCircle} period="this month" />
      </div> 
      */}

      <TwilioSmsList />

    </div>
  );
}
