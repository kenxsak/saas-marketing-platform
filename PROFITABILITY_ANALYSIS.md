# OmniFlow AI Pricing Profitability Analysis
*Generated: October 19, 2025*

---

## Current Configuration

### Google AI Pricing (2025 Rates)
- **Text Generation:** $0.10/M input tokens, $0.40/M output tokens
- **Image Generation:** $0.03 per image (Imagen 3)
- **Text-to-Speech:** $0.000016 per character

### Platform Pricing Strategy
- **Margin:** 100% markup (2x Google's cost)
- **Revenue Model:** Charge users 2x what we pay Google

### Credit System
- **Text Generation:** 1 credit per request
- **Image Generation:** 5 credits per image
- **Text-to-Speech:** 2 credits per request

### Subscription Plans

| Plan | Price/Month | AI Credits | Users |
|------|-------------|------------|-------|
| Free | $0 | 500 | 1 |
| Starter | $29 | 2,000 | 3 |
| Pro | $79 | 10,000 | 10 |
| Enterprise | $199 | 50,000 | 50 |

---

## Cost Analysis Per Operation

### Typical Text Generation (email/content)
- **Average Tokens:** ~500 input + ~1,500 output = 2,000 tokens
- **Raw Cost:** (500/1M × $0.10) + (1,500/1M × $0.40) = **$0.00065**
- **Platform Cost (2x):** $0.0013
- **Credits Used:** 1 credit

### Image Generation
- **Raw Cost:** $0.03 per image
- **Platform Cost (2x):** $0.06 per image
- **Credits Used:** 5 credits

### Text-to-Speech (500 characters)
- **Raw Cost:** 500 × $0.000016 = **$0.008**
- **Platform Cost (2x):** $0.016
- **Credits Used:** 2 credits

---

## 🚨 PROFITABILITY BY PLAN - CRITICAL ISSUES FOUND!

### 1. FREE PLAN - ❌ UNPROFITABLE
**500 credits/month | $0 revenue**

**Best Case Scenario (all text generation):**
- 500 credits = 500 text generations
- Raw Cost: 500 × $0.00065 = **$0.325**
- **Loss per user: -$0.33/month**

**Worst Case Scenario (all images):**
- 500 credits ÷ 5 = 100 images
- Raw Cost: 100 × $0.03 = **$3.00**
- **Loss per user: -$3.00/month** 🔴

**Mixed Usage (70% text, 30% images):**
- 350 credits = 350 text generations = $0.23
- 150 credits = 30 images = $0.90
- **Loss per user: -$1.13/month**

> ⚠️ **PROBLEM:** Every free user costs money. With 1,000 free users, you lose $325-$3,000/month!

---

### 2. STARTER PLAN - ✅ PROFITABLE
**2,000 credits/month | $29 revenue**

**Best Case (all text):**
- 2,000 text generations
- Raw Cost: $1.30
- **Profit: +$27.70/month** ✅

**Worst Case (all images):**
- 400 images
- Raw Cost: $12.00
- **Profit: +$17.00/month** ✅

**Mixed Usage (70% text, 30% images):**
- Raw Cost: $0.91 + $3.60 = $4.51
- **Profit: +$24.49/month** ✅

> ✅ **SAFE:** Profitable in all scenarios

---

### 3. PRO PLAN - ✅ PROFITABLE
**10,000 credits/month | $79 revenue**

**Best Case (all text):**
- 10,000 text generations
- Raw Cost: $6.50
- **Profit: +$72.50/month** ✅

**Worst Case (all images):**
- 2,000 images
- Raw Cost: $60.00
- **Profit: +$19.00/month** ✅

**Mixed Usage (70% text, 30% images):**
- Raw Cost: $4.55 + $18.00 = $22.55
- **Profit: +$56.45/month** ✅

> ✅ **SAFE:** Profitable in all scenarios

---

### 4. ENTERPRISE PLAN - ⚠️ RISKY!
**50,000 credits/month | $199 revenue**

**Best Case (all text):**
- 50,000 text generations
- Raw Cost: $32.50
- **Profit: +$166.50/month** ✅

**Worst Case (all images):**
- 10,000 images
- Raw Cost: $300.00
- **LOSS: -$101.00/month** 🔴

**Mixed Usage (70% text, 30% images):**
- Raw Cost: $22.75 + $90.00 = $112.75
- **Profit: +$86.25/month** ✅

> ⚠️ **RISKY:** Can lose money if customers generate too many images (>6,633 images)

---

## 📊 Summary of Issues

### Critical Problems

1. **Free Plan Bleeds Money**
   - Loses $0.33-$3.00 per user per month
   - 1,000 free users = **$325-$3,000 monthly loss**
   - No conversion incentive if limits are generous

2. **Enterprise Plan Vulnerability**
   - Can lose up to $101/month per customer
   - Break-even: 6,633 images = all 50,000 credits on images
   - Heavy image users are unprofitable

3. **No Dynamic Pricing Controls**
   - Super admin cannot adjust prices/credits
   - Cannot respond to Google price changes
   - Cannot implement usage caps per operation type

4. **Credit System Favors Expensive Operations**
   - Image = 5 credits but costs 46x more than text ($0.03 vs $0.00065)
   - Actual cost ratio: 1 image = 46 text generations
   - Current credit ratio: 1 image = 5 text credits (only 5x!)
   - **Gap: Should be ~50 credits per image to match actual costs**

---

## ✅ Recommended Solutions

### Immediate Fixes (Day 1)

#### 1. Fix Free Plan
**Option A: Reduce Credits**
- Change from 500 → **100 credits**
- Limits damage to $0.07-$0.60/user
- Still allows 100 text generations or 20 images for testing

**Option B: Restrict Image Generation**
- Free plan: Text & TTS only, no images
- Reduces max loss to $0.33/user
- Images become a paid feature incentive

**Option C: Trial Period Instead**
- Remove free plan entirely
- Offer 7-day free trial of Starter plan
- Requires credit card (prevents abuse)

#### 2. Fix Enterprise Plan
**Option A: Increase Price**
- $199 → **$299/month**
- Profitable even with 100% image usage
- Still competitive vs hiring AI specialist

**Option B: Reduce Credits**
- 50,000 → **30,000 credits**
- Max cost: $180 (still profitable)
- Add-on: Extra credits at $5/1,000 credits

**Option C: Add Operation Limits**
- Max 5,000 images per month (25,000 credits)
- Remaining 25,000 for text/TTS
- Prevents pure image generation abuse

#### 3. Rebalance Credit System
Current vs. Actual Cost Ratio:

| Operation | Current Credits | Actual Cost | Should Be |
|-----------|----------------|-------------|-----------|
| Text Gen | 1 | $0.00065 | 1 |
| Image | 5 | $0.03 | **50** |
| TTS | 2 | $0.008 | **12** |

**Recommended Credit System:**
- Text Generation: **1 credit** (baseline)
- Image Generation: **25 credits** (compromise: was 5, should be 50)
- Text-to-Speech: **5 credits** (was 2, should be 12)

With rebalanced credits:
- Free: 500 credits = 500 text OR 20 images OR 100 TTS (max cost: $0.60) ✅
- Enterprise: 50,000 credits = 2,000 images max (cost: $60, profit: $139) ✅

### Long-Term Solutions

#### 4. Super Admin Pricing Dashboard
Build a dashboard at `/super-admin/pricing-controls` with:
- **Adjust AI Credits per Plan** (real-time)
- **Adjust Credit Cost per Operation** (text: 1, image: 25, etc.)
- **Set Operation Limits** (max images/month)
- **Toggle Platform Margin** (1.5x to 3x)
- **Emergency Kill Switch** (pause AI for specific companies)
- **Cost Projections** (show profitability before changes)

#### 5. Usage-Based Overage Pricing
- Include base credits in subscription
- Charge $5 per 1,000 additional credits
- Auto-warn users at 80%, 90%, 100%
- Option to auto-purchase or pause AI features

#### 6. Operation-Specific Limits
```typescript
planLimits: {
  maxImagesPerMonth: 100,    // Separate from credit pool
  maxTextPerMonth: 10000,
  maxTTSPerMonth: 500,
}
```

---

## 🎯 Recommended Day 1 Action Plan

### Step 1: Immediate Credit Rebalancing
```typescript
// Update src/types/ai-usage.ts
export const DEFAULT_CREDIT_CONFIG: AICreditConfiguration = {
  textGenerationCredits: 1,      // Keep as baseline
  imageGenerationCredits: 25,    // Increase from 5 → 25
  ttsCredits: 5,                 // Increase from 2 → 5
  videoGenerationCredits: 50,    // When available
};
```

### Step 2: Adjust Free Plan
```typescript
// Update src/lib/saas-data.ts
{
  id: 'plan_free',
  name: 'Free',
  priceMonthlyUSD: 0,
  aiCreditsPerMonth: 200,        // Reduce from 500 → 200
  maxImagesPerMonth: 5,          // Add hard limit
  featureIds: ['feat_core_crm', 'feat_ai_content_gen'],
}
```

### Step 3: Adjust Enterprise Plan
```typescript
{
  id: 'plan_enterprise',
  name: 'Enterprise',
  priceMonthlyUSD: 249,          // Increase from $199 → $249
  aiCreditsPerMonth: 50000,
  maxImagesPerMonth: 1500,       // Add hard limit
}
```

### Step 4: Build Super Admin Pricing Controls
- Real-time credit adjustment
- Cost projection calculator
- Per-plan profitability metrics

---

## 📈 Projected Profitability After Fixes

### Free Plan (200 credits, 5 image max)
- Max Cost: $0.15 (text only) or $0.15 (5 images)
- **Loss per user: -$0.15/month** (acceptable for lead generation)

### Starter Plan ($29, 2,000 credits)
- Min Profit: $21.50/month
- Max Profit: $27.70/month
- **Average: +$24/month** ✅

### Pro Plan ($79, 10,000 credits)
- Min Profit: $55/month
- Max Profit: $72.50/month
- **Average: +$63/month** ✅

### Enterprise Plan ($249, 50,000 credits, 1,500 image cap)
- Min Profit: $159/month
- Max Profit: $216.50/month
- **Average: +$185/month** ✅

---

## 💰 Revenue Impact Simulation

### Scenario: 1,000 Total Users
- 700 Free users: -$105/month (acceptable marketing cost)
- 200 Starter users: +$4,800/month
- 80 Pro users: +$5,040/month
- 20 Enterprise users: +$3,700/month

**Total Monthly Profit: +$13,435/month** ✅

### Current System (Before Fixes)
- 700 Free users: -$791/month
- 200 Starter users: +$4,898/month
- 80 Pro users: +$4,516/month
- 20 Enterprise users: -$2,020/month (if heavy image users!)

**Total Monthly Profit: +$6,603/month** (or less!)

**Improvement with fixes: +$6,832/month (+103%)**

---

## Conclusion

**Current Status:** ⚠️ **NOT PROFITABLE FROM DAY 1**
- Free plan loses money on every user
- Enterprise plan vulnerable to heavy image generation
- No controls for super admin to manage costs

**After Recommended Fixes:** ✅ **PROFITABLE FROM DAY 1**
- Free plan loss minimized (<$0.15/user)
- All paid plans guaranteed profitable
- Super admin can control costs dynamically
- Projected profit: 2x higher

**Next Steps:**
1. Implement credit rebalancing (30 min)
2. Adjust free & enterprise plans (15 min)
3. Build super admin pricing dashboard (2-3 hours)
4. Add usage alerts & overage billing (2 hours)

---

**Generated by:** OmniFlow Profitability Analysis Tool
**Date:** October 19, 2025
