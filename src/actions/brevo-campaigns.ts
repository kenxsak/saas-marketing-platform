
'use server';

import { getBrevoEmailCampaigns, sendBrevoEmailCampaignNow, type BrevoAPICampaign, type GetCampaignsResult, type SendCampaignResult, addOrUpdateBrevoContact, sendTransactionalEmail, createBrevoEmailCampaign } from '@/services/brevo';

export interface FetchBrevoCampaignsActionResponse {
  success: boolean;
  campaigns?: BrevoAPICampaign[];
  count?: number;
  error?: string;
  message?: string;
}

export interface SendBrevoCampaignActionResponse {
  success: boolean;
  message?: string;
  error?: string;
}

export interface FetchBrevoCampaignSummaryActionResponse {
  success: boolean;
  totalCampaigns?: number;
  sentCampaigns?: number;
  draftCampaigns?: number;
  error?: string;
}

export async function fetchBrevoCampaignsAction(
    apiKey: string,
    limit: number = 10,
    offset: number = 0,
    sort: 'desc' | 'asc' = 'desc',
    status?: BrevoAPICampaign['status']
): Promise<FetchBrevoCampaignsActionResponse> {
  if (!apiKey) {
    return { success: false, error: "Brevo API key not provided." };
  }
  try {
    const result: GetCampaignsResult = await getBrevoEmailCampaigns(apiKey, limit, offset, sort, status);
    if (result.success) {
      return { success: true, campaigns: result.campaigns, count: result.count, message: "Campaigns fetched successfully." };
    } else {
      return { success: false, error: result.error || "Failed to fetch campaigns from Brevo." };
    }
  } catch (error: any) {
    console.error("Error in fetchBrevoCampaignsAction:", error);
    return { success: false, error: error.message || "An unexpected error occurred while fetching campaigns." };
  }
}

export async function sendBrevoCampaignAction(apiKey: string, campaignId: number): Promise<SendBrevoCampaignActionResponse> {
  if (!apiKey) {
    return { success: false, error: "Brevo API key not provided." };
  }
  if (!campaignId) {
    return { success: false, error: "Campaign ID is required to send a campaign." };
  }

  try {
    const result: SendCampaignResult = await sendBrevoEmailCampaignNow(apiKey, campaignId);
    if (result.success) {
      return { success: true, message: `Campaign ID ${campaignId} sent successfully via Brevo.` };
    } else {
      return { success: false, error: result.error || `Failed to send campaign ID ${campaignId} via Brevo.` };
    }
  } catch (error: any) {
    console.error(`Error in sendBrevoCampaignAction for campaign ID ${campaignId}:`, error);
    return { success: false, error: error.message || `An unexpected error occurred while sending campaign ID ${campaignId}.` };
  }
}

export async function fetchBrevoCampaignSummaryAction(apiKey: string): Promise<FetchBrevoCampaignSummaryActionResponse> {
  if (!apiKey) {
    return { success: false, error: "Brevo API key not provided." };
  }
  try {
    // Fetch count of sent campaigns (limit 1 is enough to get the total count for the status)
    const sentResult = await getBrevoEmailCampaigns(apiKey, 1, 0, 'desc', 'sent');
    // Fetch count of draft campaigns
    const draftResult = await getBrevoEmailCampaigns(apiKey, 1, 0, 'desc', 'draft');
    
    let sentCampaigns = 0;
    if (sentResult.success && typeof sentResult.count === 'number') {
      sentCampaigns = sentResult.count;
    } else if (!sentResult.success) {
      console.warn("Failed to fetch sent campaign stats for summary:", sentResult.error);
    }

    let draftCampaigns = 0;
    if (draftResult.success && typeof draftResult.count === 'number') {
      draftCampaigns = draftResult.count;
    } else if (!draftResult.success) {
      console.warn("Failed to fetch draft campaign stats for summary:", draftResult.error);
    }

    const totalCampaigns = sentCampaigns + draftCampaigns;

    return {
      success: true,
      totalCampaigns: totalCampaigns,
      sentCampaigns: sentCampaigns,
      draftCampaigns: draftCampaigns,
    };
  } catch (error: any) {
    console.error("Error in fetchBrevoCampaignSummaryAction:", error);
    return { success: false, error: error.message || "An unexpected error occurred while fetching Brevo campaign summary." };
  }
}
