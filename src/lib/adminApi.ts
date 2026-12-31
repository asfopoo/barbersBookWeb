export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
export const CUSTOMER_APP_URL = 'https://app.thebarbersbook.com';

export function barberBookingUrl(slug: string | null | undefined): string | null {
  return slug ? `${CUSTOMER_APP_URL}/book/${slug}` : null;
}

export function shopBookingUrl(slug: string | null | undefined): string | null {
  return slug ? `${CUSTOMER_APP_URL}/book/shop/${slug}` : null;
}

// Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  subscriptionTier: 'free' | 'pro' | 'premium';
  subscriptionStatus: 'active' | 'expired' | 'cancelled' | 'trialing' | 'none';
  subscriptionExpiresAt: string | null;
  isAdmin: boolean;
  exportCount: number;
  lastExportDate: string | null;
  bookingSlug: string | null;
  bookingEnabled: boolean;
  /** Only on the user detail response; created on first admin view. */
  referralCode?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Set when the user is soft-deleted (admin delete or self-delete). */
  deletedAt: string | null;
  /** Only on the user detail response, from server 2.42.0: who closed the account. */
  deletedBy?: 'barber' | 'admin' | null;
  /** When an admin approved the erasure of an account the barber did not delete themselves. */
  erasureApprovedAt?: string | null;
  /** From server 2.42.1: when the erasure job began on the account. No restore from then on. */
  erasureStartedAt?: string | null;
  /** When the erasure job removed the account's data. Nothing is left to restore after it. */
  erasedAt?: string | null;
}

export interface Shop {
  id: string;
  userId: string;
  ownerId: string;
  name: string;
  code: string;
  address: string | null;
  phone: string | null;
  isActive: boolean;
  estimatedWaitMinutes: number;
  logoUrl: string | null;
  primaryColor: string | null;
  welcomeMessage: string | null;
  bookingSlug: string | null;
  shopBookingEnabled: boolean;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PayoutUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  payoutFrequency: 'rolling' | 'daily' | 'weekly' | 'biweekly' | 'semimonthly';
  payoutDayOfWeek: number | null;
  lastScheduledPayoutAt: string | null;
  nextPayoutDate: string | null;
  scheduledPayoutError: string | null;
  stripePayoutsEnabled: boolean;
  taxHoldEnabled: boolean;
  taxHoldAmount: number;
}

export interface PayoutCronStatus {
  cronSchedule: string;
  nextCronRunAt: string;
  summary: {
    totalOnScheduled: number;
    withErrors: number;
    stripeEnabled: number;
  };
  users: PayoutUser[];
}

export interface PayoutRunResult {
  processedAt: string;
  usersEvaluated: number;
  payoutsInitiated: number;
  payoutsSkipped: number;
  payoutsFailed: number;
  totalAmountPaid: number;
  errors: Array<{ userId: string; email: string; error: string }>;
}

export interface FeedbackItem {
  id: string;
  userId: string | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  language: string | null;
  category: string;
  message: string;
  appVersion: string | null;
  os: string | null;
  deviceModel: string | null;
  createdAt: string;
  repliedAt: string | null;
}

export interface AffiliateTotals {
  signups: number;
  activeBarbers: number;
  payingBarbers: number;
  earnedUsd: number;
  paidUsd: number;
  owedUsd: number;
}

export interface AffiliateSummary {
  id: string;
  name: string;
  code: string;
  email: string | null;
  commissionPercent: number;
  commissionMonths: number;
  refereeRewardMonths: number;
  payoutMethod: string | null;
  payoutHandle: string | null;
  notes: string | null;
  active: boolean;
  createdAt: string;
  link: string;
  statsUrl: string;
  totals: AffiliateTotals;
}

export interface AffiliateDetail extends AffiliateSummary {
  barbers: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    createdAt: string;
    subscriptionTier: string;
    subscriptionStatus: string;
    earnedUsd: number;
    firstChargeAt: string | null;
  }[];
  commissions: {
    id: string;
    userId: string | null;
    eventType: string;
    store: string | null;
    grossUsd: number;
    commissionUsd: number;
    occurredAt: string;
    paid: boolean;
  }[];
  payouts: { id: string; amountUsd: number; method: string | null; reference: string | null; note: string | null; paidAt: string }[];
}

export interface AffiliateInput {
  name?: string;
  code?: string;
  email?: string | null;
  commissionPercent?: number;
  commissionMonths?: number;
  refereeRewardMonths?: number;
  payoutMethod?: string | null;
  payoutHandle?: string | null;
  notes?: string | null;
  active?: boolean;
}

export interface HeldReferral {
  referee: { id: string; email: string; firstName: string | null; lastName: string | null; createdAt: string; signupIp: string | null };
  referrer: { id: string; email: string; firstName: string | null; lastName: string | null; signupIp: string | null };
  refereeRewarded: boolean;
  referrerRewarded: boolean;
  reason: 'same_ip_as_referrer' | 'same_ip_as_other_referee';
}

export interface ReleaseResult {
  refereeRewards: number;
  referrerRewards: number;
  capped: number;
  errors: { userId: string; error: string }[];
}

export type AppPlatform = 'ios' | 'android';

export interface PlatformVersions {
  latestVersion: string;
  minVersion: string;
  storeUrl: string;
}

// No-show protection (the owner's review page). Shapes mirror the server's
// services/noShow/overview.ts. Dates arrive as ISO strings.
export interface NoShowBarberFacts {
  id: string;
  email: string;
  name: string;
  daysOnApp: number;
  subscriptionTier: string;
  language: string;
  timezone: string | null;
  signupIp: string | null;
  bookingSlug: string | null;
  hasPayoutAccount: boolean;
  payoutsEnabled: boolean;
}

export interface NoShowRequestRow extends NoShowBarberFacts {
  requestedAt: string;
  source: string;
  impact: string | null;
  cutsLogged: number;
  appointments: number;
  otherAccountsOnSignupIp: number;
  /** Reasons the server will not approve yet (deleted, not_premium, too_new, charge_guard). Empty when it will. */
  blocks: string[];
}

/** A barber the owner declined, or turned protection off for. Approving them puts them back. */
export interface NoShowDeclinedRow extends NoShowRequestRow {
  decidedAt: string | null;
  note: string | null;
}

/** A barber's photo ID check, with the name on the ID next to the account's. */
export interface NoShowIdentityFacts {
  /** This barber has to pass the check before a card is taken. */
  required: boolean;
  state: 'not_started' | 'started' | 'processing' | 'verified' | 'failed' | (string & {});
  failures: number;
  verifiedAt: string | null;
  /** The name on the ID, once they passed. */
  idName: string | null;
  /** Null when there is no name to compare. */
  nameMatches: boolean | null;
}

/** A barber whose first payout waits for the owner's OK. Their level may have ended since they charged. */
export interface NoShowFirstPayoutRow extends NoShowBarberFacts {
  hasProtection: boolean;
  pausedAt: string | null;
  identity: NoShowIdentityFacts;
  /** Good charges whose share has not gone out. */
  charges: number;
  shareCents: number;
  firstChargedAt: string | null;
  /** The soonest any of it could go out once OK'd. */
  nextDueAt: string | null;
}

export interface NoShowEnabledBarber extends NoShowBarberFacts {
  enabledAt: string | null;
  identity?: NoShowIdentityFacts;
  /** Their first payout is not sent until the owner OKs it. */
  firstPayoutReview?: boolean;
  firstPayoutOkAt?: string | null;
  /** "plan": their subscription level turned it on. "owner": you granted it by hand. */
  source?: 'plan' | 'owner';
  /** The stores say they hold the level that includes protection. */
  planActive?: boolean;
  planStartedAt?: string | null;
  planExpiresAt?: string | null;
  pausedAt: string | null;
  pauseReason: string | null;
  /** Why cards cannot be taken or charged for this barber right now, as the server decides it. Null when they can. */
  block?: string | null;
  /** Whether the server counts them as Premium (an admin account does). */
  premium?: boolean;
  /** Dollars. Zero until the barber picks a fee. */
  feeAmount: number;
  last30Days: {
    linksSent: number;
    pagesOpened: number;
    cardsSaved: number;
    cardsDeclined: number;
    linksExpired: number;
    chargesBlocked: number;
    chargesFailed: number;
  };
  allTime: {
    charges: number;
    chargedCents: number;
    heldCents: number;
    disputes: number;
    openDisputes?: number;
    refunds: number;
  };
  chargesLastDay: number;
  chargesLastWeek: number;
}

export interface NoShowCharge {
  id: string;
  barberId: string;
  barberEmail: string;
  appointmentId: string;
  /** YYYY-MM-DD in the barber's own calendar, or null if the appointment is gone. */
  appointmentDate: string | null;
  appointmentStart: string | null;
  serviceName: string | null;
  amountCents: number;
  platformFeeCents: number;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded' | 'disputed' | (string & {});
  failureCode: string | null;
  attempts: number;
  transferStatus: 'held' | 'sending' | 'paid' | 'cancelled' | 'reversed' | (string & {});
  transferDueAt: string | null;
  transferredAt: string | null;
  disputeStatus: string | null;
  disputedAt?: string | null;
  refundedAt?: string | null;
  /** Signs that the barber may be paying themselves (own_contact, same_network, card_on_several_clients). */
  riskSigns?: string[];
  createdAt: string;
}

export interface NoShowEvent {
  id: string;
  at: string;
  type: string;
  actor: string;
  barberId: string | null;
  barberEmail: string | null;
  detail: Record<string, unknown> | null;
}

export interface NoShowOverview {
  masterOn: boolean;
  settings: {
    /** Card processing kept from each fee: this percent of it... */
    cardFeePercent: number;
    /** ...plus this many cents. */
    cardFeeFixedCents: number;
    feeOptions: number[];
    minTenureDays: number;
    transferHoldDays: number;
    reviewMaxAgeDays: number;
    maxChargesPerDay: number;
    maxChargesPerWeek: number;
    alertRecipients: number;
    /** Barbers on the level show a photo ID before a card is taken. */
    identityCheckOn?: boolean;
    maxIdentityTries?: number;
  };
  review: {
    state: 'fresh' | 'due_soon' | 'stale';
    /** Whole days since the last review. Null when there has never been one. */
    ageDays: number | null;
    /** Whole days until payouts are held. Zero once overdue. */
    daysLeft: number;
    lastReviewedAt: string | null;
    /** When payouts are held unless the owner reviews again. */
    dueAt?: string | null;
  };
  platformPausedAt: string | null;
  platformPauseReason: string | null;
  totals: {
    heldCents: number;
    chargedLast30DaysCents: number;
    platformLast30DaysCents: number;
    /** Every disputed charge, open or closed. */
    disputes?: number;
    /** Disputes still open. */
    openDisputes: number;
  };
  requests: NoShowRequestRow[];
  declined?: NoShowDeclinedRow[];
  /** Barbers whose first payout waits for the owner's OK, oldest charge first. */
  firstPayouts?: NoShowFirstPayoutRow[];
  barbers: NoShowEnabledBarber[];
  charges: NoShowCharge[];
  events: NoShowEvent[];
}

export interface NoShowBarberDetail {
  id: string;
  email: string;
  name: string;
  enabled: boolean;
  /** How they have it: their subscription ("plan") or granted by the owner ("owner"). */
  source?: 'plan' | 'owner' | null;
  /** The stores say they hold the level that includes protection. */
  planActive?: boolean;
  pausedAt: string | null;
  pauseReason: string | null;
  minTenureDays: number;
  blocks: string[];
  identity?: {
    required: boolean;
    state: string;
    canStart: boolean;
    idName: string | null;
    failures: number;
  };
  firstPayoutOkAt?: string | null;
  request: {
    id: string;
    userId: string;
    source: string;
    impact: string | null;
    decision: string | null;
    decidedAt: string | null;
    decidedBy: string | null;
    note: string | null;
    createdAt: string;
  } | null;
  /** Newest first. Note the time is `createdAt` here and `at` in the overview. */
  events: {
    id: string;
    barberId: string | null;
    type: string;
    actor: string;
    detail: Record<string, unknown> | null;
    createdAt: string;
  }[];
}

/** A note from the owner to one barber, shown as a card on Today in the app. */
export interface OwnerNote {
  id: string;
  userId: string;
  body: string;
  /** The app screen the card offers a button for, or null. */
  link: string | null;
  createdBy: string | null;
  createdAt: string;
  seenAt: string | null;
  closedAt: string | null;
  reply: string | null;
  repliedAt: string | null;
  withdrawnAt: string | null;
  pushedAt: string | null;
}

export interface OwnerNoteList {
  /** Newest first. */
  notes: OwnerNote[];
  /** The screens a note can link to. */
  links: string[];
  maxLength: number;
}

/**
 * A request the server answered with an error. Keeps the HTTP status and the
 * JSON body (`{ error, code, ... }`) so a page can tell a missing route from a
 * rule that said no.
 */
export class AdminApiError extends Error {
  status: number;
  code: string | null;
  body: Record<string, unknown>;

  constructor(message: string, status: number, body: Record<string, unknown>) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = typeof body.code === 'string' ? body.code : null;
    this.body = body;
  }
}

export const POSTHOG_MOBILE_PROJECT = 133308;

/** PostHog keys barbers by email, so the person page is addressable by it. */
export function posthogPersonUrl(email: string): string {
  return `https://us.posthog.com/project/${POSTHOG_MOBILE_PROJECT}/person/${encodeURIComponent(email)}`;
}

/** One of the admin's passkeys, as the Passkeys page lists it. */
export interface Passkey {
  id: string;
  name: string;
  /** Kept in a synced keychain, so it is on more than one device. */
  synced: boolean;
  createdAt: string;
  lastUsedAt: string | null;
  /** The passkey this session was opened with. */
  current: boolean;
}

export type AdminSignInMethod = 'passkey' | 'password';

type SessionUser = Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'isAdmin'>;

// Auth Service
class AdminAuthService {
  private tokenKey = 'admin_token';
  private userKey = 'admin_user';
  private expiresKey = 'admin_token_expires';
  private methodKey = 'admin_signed_in_with';

  /**
   * The old way in: the app's email and password. The server stops honoring
   * it for the console once passkey sign-in is switched on (ADMIN_PASSKEY_ONLY).
   */
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Login failed');
    }

    const data = await response.json();

    // Check if user is admin
    if (!data.user.isAdmin) {
      throw new Error('Access denied: Admin privileges required');
    }

    this.startSession({ token: data.accessToken, user: data.user, expiresAt: null, method: 'password' });

    return { user: data.user, token: data.accessToken };
  }

  /** Keeps what a sign-in handed back. A passkey session says when it ends. */
  startSession(session: { token: string; user: SessionUser; expiresAt: string | null; method: AdminSignInMethod }) {
    localStorage.setItem(this.tokenKey, session.token);
    localStorage.setItem(this.userKey, JSON.stringify(session.user));
    localStorage.setItem(this.methodKey, session.method);
    if (session.expiresAt) localStorage.setItem(this.expiresKey, session.expiresAt);
    else localStorage.removeItem(this.expiresKey);
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    localStorage.removeItem(this.expiresKey);
    localStorage.removeItem(this.methodKey);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getUser(): User | null {
    const userStr = localStorage.getItem(this.userKey);
    return userStr ? JSON.parse(userStr) : null;
  }

  /** How this session was opened. A session from before passkeys was a password one. */
  signedInWith(): AdminSignInMethod | null {
    if (!this.getToken()) return null;
    return localStorage.getItem(this.methodKey) === 'passkey' ? 'passkey' : 'password';
  }

  isAuthenticated(): boolean {
    if (!this.getToken()) return false;
    const expiresAt = localStorage.getItem(this.expiresKey);
    if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
      // Over: do not leave it lying in the browser.
      this.logout();
      return false;
    }
    return true;
  }
}

// API Client
class AdminApiClient {
  private authService = new AdminAuthService();

  private async request(endpoint: string, options: RequestInit = {}) {
    const token = this.authService.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      this.authService.logout();
      window.location.href = '/admin/login';
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      // A route the server does not have answers with an HTML page, not JSON.
      const parsed: unknown = await response.json().catch(() => null);
      const body = (parsed && typeof parsed === 'object' ? parsed : {}) as Record<string, unknown>;
      const message = typeof body.error === 'string' && body.error ? body.error : 'Request failed';
      throw new AdminApiError(message, response.status, body);
    }

    return response.json();
  }

  // Users
  async getUsers(params: {
    page?: number;
    limit?: number;
    search?: string;
    tier?: string;
    status?: string;
    includeDeleted?: boolean;
  }) {
    const queryString = new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString();

    return this.request(`/api/admin/users?${queryString}`);
  }

  async getUser(id: string) {
    return this.request(`/api/admin/users/${id}`);
  }

  async updateUser(
    id: string,
    data: {
      isAdmin?: boolean;
      exportCount?: number;
      bookingEnabled?: boolean;
    }
  ) {
    return this.request(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async resetUserPassword(id: string): Promise<{ tempPassword: string }> {
    return this.request(`/api/admin/users/${id}/reset-password`, {
      method: 'POST',
    });
  }

  async generateUserBookingSlug(id: string): Promise<{ bookingSlug: string }> {
    return this.request(`/api/admin/users/${id}/booking-slug`, {
      method: 'POST',
    });
  }

  async deleteUser(id: string) {
    return this.request(`/api/admin/users/${id}`, {
      method: 'DELETE',
    });
  }

  async grantTrial(id: string, days: number | 'lifetime'): Promise<{
    message: string;
    subscriptionTier: string;
    subscriptionStatus: string;
    subscriptionExpiresAt: string;
  }> {
    return this.request(`/api/admin/users/${id}/grant-trial`, {
      method: 'POST',
      body: JSON.stringify(days === 'lifetime' ? { lifetime: true } : { days }),
    });
  }

  async restoreUser(id: string): Promise<{ message: string }> {
    return this.request(`/api/admin/users/${id}/restore`, {
      method: 'POST',
    });
  }

  /**
   * Approves the erasure of a deleted account's data, or takes the approval
   * back. The server refuses once the erasure job has started on the account.
   */
  async setErasureApproval(id: string, approved: boolean): Promise<{ erasureApprovedAt: string | null }> {
    return this.request(`/api/admin/users/${id}/erasure`, {
      method: 'POST',
      body: JSON.stringify({ approved }),
    });
  }

  // Shops
  async getShops(params: {
    page?: number;
    limit?: number;
    search?: string;
    active?: boolean;
  }) {
    const queryString = new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString();

    return this.request(`/api/admin/shops?${queryString}`);
  }

  // Analytics
  async getRevenueAnalytics(startDate?: string, endDate?: string) {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);

    return this.request(`/api/admin/analytics/revenue?${params.toString()}`);
  }

  async getUserAnalytics() {
    return this.request('/api/admin/analytics/users');
  }

  async getHaircuts(params: {
    startDate?: string;
    endDate?: string;
    userId?: string;
    limit?: number;
  }) {
    const queryString = new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString();

    return this.request(`/api/admin/haircuts?${queryString}`);
  }

  async getExpenses(params: {
    startDate?: string;
    endDate?: string;
    userId?: string;
    limit?: number;
  }) {
    const queryString = new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString();

    return this.request(`/api/admin/expenses?${queryString}`);
  }

  // Invitations
  async getInvitations(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    shopId?: string;
  }) {
    const queryString = new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString();

    return this.request(`/api/admin/invitations?${queryString}`);
  }

  async cancelInvitation(id: string) {
    return this.request(`/api/admin/invitations/${id}`, {
      method: 'DELETE',
    });
  }

  async blastTapToPayEmail(): Promise<{ sent: number; failed: number; total: number; errors?: string[] }> {
    return this.request('/api/admin/blast/tap-to-pay-email', { method: 'POST' });
  }

  async blastTapToPayPush(): Promise<{ sent: number; failed: number; total: number }> {
    return this.request('/api/admin/blast/tap-to-pay-push', { method: 'POST' });
  }

  // Feedback inbox
  async getFeedback(status: 'open' | 'all' = 'all'): Promise<{ feedback: FeedbackItem[]; openCount: number }> {
    return this.request(`/api/admin/feedback${status === 'open' ? '?status=open' : ''}`);
  }

  async setFeedbackReplied(id: string, replied: boolean): Promise<{ id: string; repliedAt: string | null }> {
    return this.request(`/api/admin/feedback/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ replied }),
    });
  }

  // Held referral rewards
  // Paid affiliates
  async getAffiliates(): Promise<{ affiliates: AffiliateSummary[] }> {
    return this.request('/api/admin/affiliates');
  }

  async getAffiliate(id: string): Promise<AffiliateDetail> {
    return this.request(`/api/admin/affiliates/${id}`);
  }

  async createAffiliate(input: AffiliateInput): Promise<AffiliateDetail> {
    return this.request('/api/admin/affiliates', { method: 'POST', body: JSON.stringify(input) });
  }

  async updateAffiliate(id: string, input: AffiliateInput): Promise<AffiliateDetail> {
    return this.request(`/api/admin/affiliates/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
  }

  async recordAffiliatePayout(
    id: string,
    input: { method?: string; reference?: string; note?: string },
  ): Promise<{ id: string; amountUsd: number; commissions: number }> {
    return this.request(`/api/admin/affiliates/${id}/payouts`, { method: 'POST', body: JSON.stringify(input) });
  }

  async getHeldReferrals(): Promise<{ held: HeldReferral[] }> {
    return this.request('/api/admin/referrals/held');
  }

  async releaseReferral(refereeId: string): Promise<ReleaseResult> {
    return this.request(`/api/admin/referrals/${refereeId}/release`, { method: 'POST' });
  }

  // Store versions (what the app's update prompt compares against)
  async getAppConfig(): Promise<Record<AppPlatform, PlatformVersions>> {
    return this.request('/api/app-config', { cache: 'no-store' });
  }

  async setAppVersions(
    platform: AppPlatform,
    data: { latestVersion?: string; minVersion?: string },
  ): Promise<PlatformVersions> {
    return this.request(`/api/app-config/${platform}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // No-show protection (owner review page)
  async getNoShowOverview(): Promise<NoShowOverview> {
    return this.request('/api/admin/no-show/overview', { cache: 'no-store' });
  }

  /** The owner says they looked the page over. Returns the fresh overview. */
  async markNoShowReviewed(): Promise<NoShowOverview> {
    return this.request('/api/admin/no-show/reviewed', { method: 'POST' });
  }

  async getNoShowBarber(id: string): Promise<NoShowBarberDetail> {
    return this.request(`/api/admin/no-show/barbers/${id}`, { cache: 'no-store' });
  }

  async noShowBarberAction(
    id: string,
    action: 'approve' | 'decline' | 'pause' | 'resume' | 'revoke' | 'first-payout-ok' | 'identity-reset',
    note?: string,
  ): Promise<{ ok: boolean; changed?: boolean }> {
    return this.request(`/api/admin/no-show/barbers/${id}/${action}`, {
      method: 'POST',
      body: JSON.stringify(note ? { note } : {}),
    });
  }

  async noShowPlatformAction(action: 'pause' | 'resume'): Promise<{ ok: boolean; changed?: boolean }> {
    return this.request(`/api/admin/no-show/platform/${action}`, { method: 'POST' });
  }

  async refundNoShowCharge(id: string): Promise<{ ok: boolean; status: string; transferStatus: string }> {
    return this.request(`/api/admin/no-show/charges/${id}/refund`, { method: 'POST' });
  }

  // Notes to one barber (the card on Today in the app)
  async getOwnerNotes(userId: string): Promise<OwnerNoteList> {
    return this.request(`/api/admin/notes?userId=${encodeURIComponent(userId)}`, { cache: 'no-store' });
  }

  async createOwnerNote(userId: string, body: string, link: string | null): Promise<{ note: OwnerNote }> {
    return this.request('/api/admin/notes', {
      method: 'POST',
      body: JSON.stringify({ userId, body, link }),
    });
  }

  /** A push that points the barber at a note still on their screen. */
  async pushOwnerNote(id: string): Promise<{ ok: boolean }> {
    return this.request(`/api/admin/notes/${id}/push`, { method: 'POST' });
  }

  async withdrawOwnerNote(id: string): Promise<{ note: OwnerNote }> {
    return this.request(`/api/admin/notes/${id}/withdraw`, { method: 'POST' });
  }

  // Payout Cron
  async getPayoutCronStatus(): Promise<PayoutCronStatus> {
    return this.request('/api/admin/payouts/users');
  }

  async triggerPayoutRun(): Promise<PayoutRunResult> {
    return this.request('/api/admin/payouts/trigger', { method: 'POST' });
  }

  async recalculateTaxHolds(): Promise<{ updated: number; failed: number; total: number; errors: { email: string; error: string }[] }> {
    return this.request('/api/admin/payouts/recalculate-tax-holds', { method: 'POST' });
  }

  async getTaxBreakdown(userId: string): Promise<{
    taxRate: number;
    holdEnabled: boolean;
    taxHoldEnabledSince: string | null;
    holdEarnings: number;
    holdTips: number;
    holdTotal: number;
    calculatedHold: number;
    dbHold: number;
    transactionCount: number;
    periodStart: string | null;
    periodEnd: string | null;
  }> {
    return this.request(`/api/admin/payouts/tax-breakdown/${userId}`);
  }

  // Passkeys (server 2.43.0). These want a session a passkey opened; adding
  // and removing also want that passkey touched in the last five minutes
  // (403 with code admin_fresh_touch_required). See lib/adminPasskeys.ts.
  async getPasskeys(): Promise<{ passkeys: Passkey[]; freshForSeconds: number }> {
    return this.request('/api/admin-auth/passkeys');
  }

  async passkeyOptions(): Promise<{ challengeId: string; options: unknown }> {
    return this.request('/api/admin-auth/passkeys/options', { method: 'POST', body: '{}' });
  }

  async savePasskey(body: { challengeId: string; response: unknown; name: string }): Promise<{ passkey: Passkey }> {
    return this.request('/api/admin-auth/passkeys', { method: 'POST', body: JSON.stringify(body) });
  }

  async deletePasskey(id: string): Promise<{ removed: string }> {
    return this.request(`/api/admin-auth/passkeys/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
}

export const adminAuth = new AdminAuthService();
export const adminApi = new AdminApiClient();
