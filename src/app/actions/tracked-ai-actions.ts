
'use server';

/**
 * Tracked AI Actions - Centralized server actions that wrap AI flows with usage tracking.
 * 
 * All AI operations from the UI should go through these actions to ensure:
 * 1. Quota checking before execution
 * 2. Usage tracking only on success
 * 3. Cost calculation with proper margins
 * 4. Proper company/user attribution
 */

import { executeAIOperation } from '@/lib/ai-wrapper';
import { getGeminiApiKeyForCompany } from './ai-api-key-actions';
import { generateImageWithAiFlow, type GenerateImageWithAiFlowInput } from '@/ai/flows/generate-image-with-ai-flow';
import { generateSocialMediaContent, type GenerateSocialMediaContentInput } from '@/ai/flows/generate-social-media-content-flow';
import { generateTTSWithAiFlow, type GenerateTTSWithAiFlowInput } from '@/ai/flows/generate-tts-with-ai-flow';
import { generateEmailContent, type GenerateEmailContentInput } from '@/ai/flows/generate-email-content-flow';
import { generateSmsContent, type GenerateSmsContentInput } from '@/ai/flows/generate-sms-content-flow';
import { generateWhatsappMessage, type GenerateWhatsappMessageInput } from '@/ai/flows/generate-whatsapp-message-flow';
import { generateTaskSuggestions, type GenerateTaskSuggestionsInput } from '@/ai/flows/generate-task-suggestions-flow';
import { generateGoogleAdsKeywords, type GenerateGoogleAdsKeywordsInput } from '@/ai/flows/generate-google-ads-keywords-flow';
import { generateGoogleSearchAdCopy, type GenerateGoogleSearchAdCopyInput } from '@/ai/flows/generate-google-search-ad-copy-flow';
import { generateFacebookInstagramAdContent, type GenerateFacebookInstagramAdContentInput } from '@/ai/flows/generate-facebook-instagram-ad-content-flow';
import { generateLinkedInAdContent, type GenerateLinkedInAdContentInput } from '@/ai/flows/generate-linkedin-ad-content-flow';
import { generateTiktokReelsAdContent, type GenerateTiktokReelsAdContentInput } from '@/ai/flows/generate-tiktok-reels-ad-content-flow';
import { generateYouTubeAdContent, type GenerateYouTubeAdContentInput } from '@/ai/flows/generate-youtube-ad-content-flow';
import { aiOnboardingAssistant, type AiOnboardingAssistantInput } from '@/ai/flows/ai-onboarding-assistant';
import { generateEnhancedPrompt, type GenerateEnhancedPromptInput } from '@/ai/flows/generate-enhanced-prompt-flow';
import { generateHashtagSuggestions, type GenerateHashtagSuggestionsInput } from '@/ai/flows/generate-hashtag-suggestions-flow';
import { generateSubjectAndCtas, type GenerateSubjectAndCtaInput } from '@/ai/flows/generate-subject-and-cta-flow';
import { aiReviewResponder, type AiReviewResponderInput } from '@/ai/flows/ai-review-responder';
import { getTrendingTopicSuggestions, type GetTrendingTopicSuggestionsInput } from '@/ai/flows/get-trending-topic-suggestions-flow';
import { estimateTokenCount } from '@/lib/ai-cost-calculator';


// Generic wrapper for any AI flow that returns a promise
async function executeTrackedOperation<InputType, OutputType>(
  companyId: string,
  userId: string,
  operationType: 'text_generation' | 'image_generation' | 'text_to_speech',
  model: 'gemini-2.0-flash' | 'imagen-3' | 'gemini-tts',
  feature: string,
  input: InputType,
  aiFunction: (input: InputType) => Promise<OutputType>
): Promise<{ success: boolean; data?: OutputType; error?: string; quotaInfo?: { remaining: number, limit: number, consumed: number } }> {
  try {
    const { apiKey, type: apiKeyType } = await getGeminiApiKeyForCompany(companyId);

    const result = await executeAIOperation<OutputType>({
      companyId,
      userId,
      operationType,
      model,
      feature,
      apiKeyType,
      operation: async () => {
        try {
          const output = await aiFunction({ ...input, apiKey });

          // Estimate usage metrics based on operation type
          let metrics: any = {};
          if (operationType === 'text_generation' && output) {
            // A more robust check for different output shapes
            let textContent = '';
            if (typeof output === 'string') {
              textContent = output;
            } else if (typeof output === 'object' && output && 'textContent' in output && typeof (output as any).textContent === 'string') {
              textContent = (output as any).textContent;
            } else if (typeof output === 'object' && output && 'response' in output && typeof (output as any).response === 'string') {
              textContent = (output as any).response;
            } else if (typeof output === 'object' && output && 'variations' in output && Array.isArray((output as any).variations)) {
              textContent = (output as any).variations.map((v: any) => v.textContent || '').join(' ');
            } else if (typeof output === 'object' && output && 'suggestions' in output && Array.isArray((output as any).suggestions)) {
                // For things like keyword suggester or hashtag suggester
                const suggestions = (output as any).suggestions;
                if (suggestions.every(s => typeof s === 'string')) {
                    textContent = suggestions.join(' ');
                } else if (suggestions.every(s => typeof s === 'object' && s.topic)) {
                    textContent = suggestions.map((s: any) => s.topic + ' ' + (s.reasoning || '')).join(' ');
                } else {
                    textContent = JSON.stringify(output);
                }
            } else if (typeof output === 'object') {
              textContent = JSON.stringify(output);
            }
          
            metrics.inputTokens = estimateTokenCount(JSON.stringify(input));
            metrics.outputTokens = estimateTokenCount(textContent);
            metrics.imageCount = 0;
            metrics.characterCount = 0;
          } else if (operationType === 'image_generation') {
              metrics.imageCount = 1; // THE DEFINITIVE FIX
              metrics.inputTokens = 0;
              metrics.outputTokens = 0;
              metrics.characterCount = 0;
          } else if (operationType === 'text_to_speech' && typeof input === 'object' && input && 'text' in input) {
              metrics.characterCount = (input as any).text.length;
              metrics.inputTokens = 0;
              metrics.outputTokens = 0;
              metrics.imageCount = 0;
          }
          
          return { success: true, data: output, ...metrics };
        } catch (error: any) {
          return { success: false, error: error.message };
        }
      },
    });

    return {
      success: result.success,
      data: result.data,
      error: result.error,
      quotaInfo: result.quotaInfo,
    };
  } catch (error: any) {
    console.error(`Error in executeTrackedOperation for ${feature}:`, error);
    return {
      success: false,
      error: error.message || `Failed to execute tracked operation for ${feature}`,
    };
  }
}

// --- Specific Tracked Actions ---

export async function generateTrackedImageAction(companyId: string, userId: string, input: GenerateImageWithAiFlowInput) {
  return await executeTrackedOperation(companyId, userId, 'image_generation', 'imagen-3', 'Image Generator', input, generateImageWithAiFlow);
}

export async function generateTrackedSocialContentAction(companyId: string, userId: string, input: GenerateSocialMediaContentInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Content Factory', input, generateSocialMediaContent);
}

export async function generateTrackedTTSAction(companyId: string, userId: string, input: GenerateTTSWithAiFlowInput) {
  return await executeTrackedOperation(companyId, userId, 'text_to_speech', 'gemini-tts', 'TTS Generator', input, generateTTSWithAiFlow);
}

export async function generateTrackedEmailContentAction(companyId: string, userId: string, input: GenerateEmailContentInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Email Content AI', input, generateEmailContent);
}

export async function generateTrackedSmsContentAction(companyId: string, userId: string, input: GenerateSmsContentInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'SMS Content AI', input, generateSmsContent);
}

export async function generateTrackedWhatsappMessageAction(companyId: string, userId: string, input: GenerateWhatsappMessageInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'WhatsApp Message AI', input, generateWhatsappMessage);
}

export async function generateTrackedTaskSuggestionsAction(companyId: string, userId: string, input: GenerateTaskSuggestionsInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Task Suggestion AI', input, generateTaskSuggestions);
}
  
export async function generateTrackedGoogleAdsKeywordsAction(companyId: string, userId: string, input: GenerateGoogleAdsKeywordsInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Google Ads Keywords', input, generateGoogleAdsKeywords);
}
  
export async function generateTrackedGoogleSearchAdCopyAction(companyId: string, userId: string, input: GenerateGoogleSearchAdCopyInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Google Ads Copy', input, generateGoogleSearchAdCopy);
}
  
export async function generateTrackedFacebookAdAction(companyId: string, userId: string, input: GenerateFacebookInstagramAdContentInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Facebook/IG Ads', input, generateFacebookInstagramAdContent);
}
  
export async function generateTrackedLinkedInAdAction(companyId: string, userId: string, input: GenerateLinkedInAdContentInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'LinkedIn Ads', input, generateLinkedInAdContent);
}

export async function generateTrackedTiktokReelsAdAction(companyId: string, userId: string, input: GenerateTiktokReelsAdContentInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'TikTok/Reels Ads', input, generateTiktokReelsAdContent);
}

export async function generateTrackedYouTubeAdAction(companyId: string, userId: string, input: GenerateYouTubeAdContentInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'YouTube Ads', input, generateYouTubeAdContent);
}

export async function generateTrackedOnboardingAssistantAction(companyId: string, userId: string, input: AiOnboardingAssistantInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'AI Onboarding Assistant', input, aiOnboardingAssistant);
}

export async function generateTrackedEnhancedPromptAction(companyId: string, userId: string, input: GenerateEnhancedPromptInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Prompt Enhancer', input, generateEnhancedPrompt);
}

export async function generateTrackedHashtagAction(companyId: string, userId: string, input: GenerateHashtagSuggestionsInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Hashtag Suggester', input, generateHashtagSuggestions);
}

export async function generateTrackedSubjectAndCtasAction(companyId: string, userId: string, input: GenerateSubjectAndCtaInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Subject/CTA AI', input, generateSubjectAndCtas);
}

export async function generateTrackedReviewResponseAction(companyId: string, userId: string, input: AiReviewResponderInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Review Responder', input, aiReviewResponder);
}
  
export async function generateTrackedTrendingTopicAction(companyId: string, userId: string, input: GetTrendingTopicSuggestionsInput) {
  return await executeTrackedOperation(companyId, userId, 'text_generation', 'gemini-2.0-flash', 'Trending Topics', input, getTrendingTopicSuggestions);
}
