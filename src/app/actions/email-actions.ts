
'use server';

import { sendTransactionalEmail, type SendTransactionalEmailResult } from '@/services/brevo';
import { trackAIUsage } from '@/lib/ai-usage-tracker';

export async function sendEmailAction({
  apiKey,
  senderEmail,
  senderName,
  recipientEmail,
  recipientName,
  subject,
  htmlContent,
}: {
  apiKey: string;
  senderEmail: string;
  senderName: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  htmlContent: string;
}): Promise<SendTransactionalEmailResult> {
  try {
    const result = await sendTransactionalEmail(
      apiKey,
      senderEmail,
      senderName,
      recipientEmail,
      recipientName,
      subject,
      htmlContent
    );
    return result;
  } catch (error: any) {
    console.error('Error in sendEmailAction:', error);
    return { success: false, error: error.message || 'Failed to send email' };
  }
}
