
"use client";

import { useSidebar } from '@/components/ui/sidebar';
import { SheetTitle } from '@/components/ui/sheet';
import { SidebarHeader as CustomSidebarHeaderDiv } from '@/components/ui/sidebar';
import { BotIcon } from 'lucide-react';
import Link from 'next/link';

export default function AppSidebarHeader() {
  const { isMobile } = useSidebar();

  return (
    <CustomSidebarHeaderDiv className="p-4">
      <Link href="/" className="flex items-center gap-2" aria-label="Go to Dashboard">
        <BotIcon className="h-8 w-8 text-primary" />
        {isMobile ? (
          <SheetTitle asChild>
            <h1 className="text-xl font-semibold text-primary">OmniFlow</h1>
          </SheetTitle>
        ) : (
          <h1 className="text-xl font-semibold text-primary group-data-[collapsible=icon]:hidden">OmniFlow</h1>
        )}
      </Link>
    </CustomSidebarHeaderDiv>
  );
}
