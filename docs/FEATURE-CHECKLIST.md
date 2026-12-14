# ISHTAR Academy — Master delivery checklist

## Identity and access
- [ ] Phone-number signup/login, OTP confirmation, password reset and account recovery
- [ ] WhatsApp OTP provider selection, template approval, delivery retries, rate limits and abuse prevention
- [ ] Player, parent, coach, staff and admin roles; server-enforced permissions
- [ ] Parent can request links to multiple children; staff verifies each link
- [ ] Session/device management, sign-out other devices, account suspension and audit trail
- [ ] Initial administrator provisioned securely; forced password change and MFA

## Academy structure
- [x] Schema foundations for branches, age categories, teams and coach assignments
- [ ] Complete management screens and validation for branches, categories and teams
- [ ] Dynamic age groups based on configured birth-year/age ranges

## Player and parent
- [x] Schema foundations for player profiles and parent-child links
- [ ] Full player profile editor and photo consent/storage flow
- [ ] Parent portal limited to verified linked children only
- [ ] Parent view for schedules, attendance, evaluations, matches, fees, announcements and messages

## Coaching and sports operations
- [x] Schema foundations for sessions, attendance, evaluations, matches and stats
- [ ] Coach dashboard limited to assigned teams and players
- [ ] Attendance roster, manual marking, QR scan and correction audit
- [ ] Trial booking, attendance, coach evaluation and admin acceptance/rejection workflow
- [ ] Match lineups, results, player stats and season summaries
- [ ] Skill challenges with media submissions and coach review
- [ ] Achievement criteria engine based only on verified records
- [ ] Categorized training-video library and access controls

## AI character
- [x] Consent-aware AI job table and server-side job creation foundation
- [ ] Secure upload, face/photo handling review, guardian consent, provider adapter
- [ ] Generate academy-kit portrait, preview, approve, regenerate and delete
- [ ] Player card export/share with privacy controls
- [ ] Provider cost caps, quotas, retries and moderation

## QR and notifications
- [x] Short-lived QR session and check-in function foundations
- [ ] Production rate limiting, device binding/abuse controls and coach attendance UX
- [ ] Push notification subscriptions, VAPID configuration, reminders and delivery logs
- [ ] In-app notification preferences and parent/minor notification rules

## Finance and store
- [x] Schema foundations for plans, subscriptions, payments, proofs, expenses, products, variants, stock and orders
- [x] Transactional server-side checkout function calculates prices and stock from database records
- [ ] Payment verification queue, receipts, partial payments, discounts and overdue reports
- [ ] Expense management and finance exports
- [ ] Product catalog, sizes/colors/barcodes, inventory adjustments and stock alerts
- [ ] Cart, checkout, cash on delivery/manual transfer, order lifecycle and returns
- [ ] Payment gateway integration only after explicit provider approval

## Communication and sensitive data
- [x] Conversation/message and restricted health-record schema foundations
- [ ] Safe messaging, staff inbox, attachment scanning and guardian oversight for minors
- [ ] Granular health-record permissions, consent records, retention/deletion policy

## Quality and launch
- [ ] Replace every placeholder with tested screens and connected workflows
- [ ] Automated unit, integration, RLS and end-to-end tests for every role
- [ ] Backup/restore drill, migration rollback plan, monitoring and incident process
- [ ] Accessibility, RTL/LTR, low-bandwidth and Android device testing
- [ ] Camera, QR, upload, push, printer and offline/PWA testing
- [ ] Security review and privacy policy/terms/consent documents
- [ ] Owner acceptance testing before Cloudflare/Supabase production deployment
