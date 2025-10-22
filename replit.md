# OmniFlow - Business Automation Platform

## Overview

OmniFlow is a Next.js-based SaaS platform providing an all-in-one business automation solution. It integrates CRM, email/SMS/WhatsApp marketing, AI-powered content generation, and multi-platform lead synchronization. Leveraging Firebase for authentication and data, OmniFlow helps businesses manage leads, automate marketing, and utilize AI for content and strategy. The platform supports multi-tenancy, role-based access, and subscription-based feature gating, with a vision to offer a comprehensive, AI-driven automation suite for businesses, ensuring profitability and global market readiness from day one.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: Next.js 15 (App Router, React Server Components)
- **UI**: shadcn/ui (Radix UI), Tailwind CSS (custom theming), Responsive design, light/dark mode, TypeScript-first.
- **State Management**: React Context API (auth, currency), TanStack Query (server state)
- **Forms**: React Hook Form with Zod validation

### Backend
- **Operations**: Next.js Server Actions for all backend logic.
- **Authentication**: Firebase Authentication with custom AppUser model for roles (SuperAdmin, Admin, Manager, User) and company context.
- **Authorization**: Role-based access control and feature flags tied to subscription plans.
- **Data Architecture**: Multi-tenant, company-scoped Firestore collections.

### Data Storage
- **Primary Database**: Firebase Firestore (company-level isolation for leads, campaigns, tasks, etc.). API keys are stored encrypted.
- **Client-Side**: IndexedDB for content drafts.

### AI Integration
- **Framework**: Google Genkit AI (LLM workflows)
- **Models**: Gemini 2.0 Flash (text), Imagen 3 (image), Gemini TTS (text-to-speech).
- **Use Cases**: Email/social media content, ad copy, business strategy, image generation, text-to-speech, hashtag/CTA suggestions, review responses.
- **Design**: Server-side execution for security and consistency.
- **Authentication**: API key-based (Google AI Studio).
- **AI Usage Tracking**: Comprehensive system for tracking AI API usage, calculating costs, and managing credits/quotas. Supports company-owned API keys, with real-time alerts and historical trends.
- **Profitability**: Dynamic credit configuration based on actual API costs, operation-specific limits, and overage pricing to ensure profitability across all plans. Pre-flight checks enforce limits and allow for overage monetization on paid plans.

### Email Automation System
- **Pattern**: Event-driven with state tracking (e.g., newLead, newCustomer triggers).
- **Execution**: Cron-triggered runner processes steps and delays, tracking progress per lead in `AutomationState` documents.
- **Scheduling**: Automated via cron jobs (Google Cloud Scheduler, external services, or Vercel Cron). See `docs/automation-scheduling-setup.md` for complete setup guide.
- **Testing**: Admin testing page at `/settings/automation-testing` for manual triggering and monitoring.
- **Health Check**: `/api/run-automations/test` endpoint for connectivity verification.
- **Features**: Daily/hourly quotas per plan, circuit breaker protection, detailed logging, secure authentication with CRON_SECRET.

### Multi-Tenancy & Access Control
- **Isolation**: All data scoped by `companyId` in Firestore.
- **Roles**: SuperAdmin, Admin, Manager, User hierarchy with comprehensive RBAC.
- **Feature Flags**: Subscription plan determines feature access.
- **Manager Capabilities**:
  - **CAN**: View all company users/invitations, invite users (user role only), revoke user invitations, access full CRM (view/assign/delegate leads, reporting), manage automations, view profile/notifications.
  - **CANNOT**: Invite/delete managers or admins, delete users, access API keys, change company settings, perform admin-only operations.
- **Security Layers**: Multi-layered enforcement via Firestore rules, server action validation, and UI restrictions to prevent privilege escalation.

### User Management & Invitations
- **Automated Email Invitations**: Admins can invite users via email using Brevo integration.
- **Email Template**: Professional HTML invitation emails with company branding and direct signup links.
- **Sender Configuration**: Uses company's verified Brevo sender email/name (configured in Settings > API Keys).
- **Security**: Sender domain must be verified in Brevo account to prevent delivery failures.
- **Graceful Fallback**: System provides clear messaging when Brevo configuration is incomplete.
- **Implementation**: Server actions handle invitation creation + email sending atomically.

### Subscription & Billing
- **Tiers**: Free, Starter, Pro, Enterprise with distinct feature sets, user limits, and AI credits.
- **Trial System**: Configurable trial periods.
- **Global Pricing**: Automatic currency conversion for over 50 currencies based on user's country, with real-time exchange rates.
- **Pricing Strategy**: Optimized for local purchasing power with USD as the source of truth, ensuring competitive and profitable offerings globally.

### Security
- **Encryption**: AES-GCM for API keys at rest in Firestore.
- **Isolation**: Comprehensive Firestore security rules for multi-tenant data isolation and role-based permissions.
- **Validation**: Zod schema validation for environment variables.
- **Health**: `/api/health` endpoint for monitoring.

## External Dependencies

### Core Infrastructure
- **Firebase**: Authentication, Firestore.
- **Next.js 15**: Web framework.
- **React 18**: UI library.

### UI & Styling
- **Tailwind CSS**: Styling framework.
- **shadcn/ui**: Component library.
- **Lucide React**: Icons.
- **Recharts**: Data visualization.

### AI & Automation
- **Google Genkit**: AI orchestration.
- **@genkit-ai/googleai**: Gemini model integration.
- **Zod**: Schema validation.

### Third-Party API Integrations
- **Brevo API**: Email marketing.
- **Twilio API**: SMS/WhatsApp messaging.
- **HubSpot API**: CRM integration.
- **Bitrix24 API**: CRM integration.
- **Zoho CRM API**: CRM integration (OAuth 2.0).
- **ImgBB API**: Image hosting for AI-generated images.
- **exchangerate-api.com**: Real-time currency exchange rates.

### State Management & Data Fetching
- **TanStack React Query**: Server state management.
- **@tanstack-query-firebase/react**: Firebase query hooks.
- **React Hook Form**: Form management.

### Utilities
- **date-fns**: Date manipulation.
- **idb (IndexedDB)**: Client-side storage.