import { CurrencyOption, WatermarkSettings, QuoteCustomerInfo, PlanColumn, AddonItem, CustomServiceItem, DiscountSettings, CreatorContactInfo, QuoteData } from '../types';

export const FX_RATE_DATE = '2026-12-09';

export const CURRENCIES: CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rateVsUSD: 1.0 },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', rateVsUSD: 3.6725 },
  { code: 'EUR', symbol: '€', name: 'Euro', rateVsUSD: 0.9191 },
  { code: 'GBP', symbol: '£', name: 'British Pound', rateVsUSD: 0.7686 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rateVsUSD: 92.45 },
];

export const DEFAULT_WATERMARK: WatermarkSettings = {
  enabled: true,
  text: 'TESTGRID · CONFIDENTIAL ESTIMATE',
  subtext: 'PROPOSAL FOR REVIEW ONLY',
  opacity: 0.08,
  fontSize: 10, // rem for CSS, pt for PDF
  color: '#2c3260',
  angle: -20,
  repeat: true,
};

export const DEFAULT_CUSTOMER: QuoteCustomerInfo = {
  quoteNumber: 'TG-2026-8041',
  customerName: 'Acme Enterprises Inc.',
  customerEmail: 'procurement@acme.com',
  customerOrganization: 'Acme Enterprises Inc.',
  companyName: 'TestGrid Labs Inc.',
  preparedBy: 'Damanjeet Singh',
  preparedByTitle: 'Senior Enterprise Solutions Architect',
  preparedByEmail: 'damanjeet@testgrid.io',
  date: new Date().toISOString().split('T')[0],
  validityDays: '30 days',
  paymentTerms: 'Net 30 Days',
  currency: 'USD',
};

export const DEFAULT_CREATOR_INFO: CreatorContactInfo = {
  authorName: 'TestGrid Solutions Engineering',
  authorRole: 'Enterprise Architecture & Advisory',
  authorEmail: 'sales@testgrid.io',
  authorPhone: '+1 (800) 555-8378',
  companyWebsite: 'https://testgrid.io',
  supportEmail: 'support@testgrid.io',
};

export function defaultPremiumItems(deploymentId: string): AddonItem[] {
  return [
    { id: `${deploymentId}-ai-seats`, label: 'CoTester / AI seats', iconName: 'Bot', cost: 3000, selected: false, category: 'AI · annual per seat', qty: 0, unlimitedAnnualPrice: 0, discountable: true },
    { id: `${deploymentId}-audio-devices`, label: 'Audio devices', iconName: 'PlayCircle', cost: 1000, selected: false, category: 'Audio · annual per device', qty: 0, unlimitedAnnualPrice: 0, discountable: true },
    { id: `${deploymentId}-accessibility`, label: 'Accessibility', iconName: 'Accessibility', cost: 1000, selected: false, category: 'Annual per unit', qty: 0, unlimitedAnnualPrice: 0, discountable: true },
    { id: `${deploymentId}-visual-api`, label: 'Visual testing + API automation', iconName: 'Eye', cost: 2500, selected: false, category: 'Annual package', qty: 0, unlimitedAnnualPrice: 0, discountable: true },
    { id: `${deploymentId}-pos-kiosk`, label: 'POS / KIOSK devices & scanners', iconName: 'ScanBarcode', cost: 0, selected: false, category: 'Annual per unit · set rate', qty: 0, unlimitedAnnualPrice: 0, discountable: true },
    { id: `${deploymentId}-load-vus`, label: 'Load testing virtual users', iconName: 'TrendingUp', cost: 0, selected: false, category: 'Annual per virtual user · set rate', qty: 0, unlimitedAnnualPrice: 0, discountable: true },
    { id: `${deploymentId}-tokens`, label: 'AI token usage', iconName: 'Bot', cost: 0, selected: true, category: 'Unlimited included', qty: 'Unlimited', unlimitedAnnualPrice: 0, discountable: false },
  ];
}

export const DEFAULT_PLANS: PlanColumn[] = [
  {
    id: 'hostedPlanBox',
    title: 'Private Cloud',
    badge: 'Private cloud',
    iconName: 'Cloud',
    selectedTierId: 'tier-hosted-1',
    tiers: [
      {
        id: 'tier-hosted-1',
        prefix: 'Hosted',
        label: 'Tier 1 (Standard)',
        deviceCost: 3000,
        deviceQty: 0,
        customerDeviceQty: 0,
        deviceDiscountable: true,
        browserCost: 1500,
        browserQty: 0,
        premiumItems: defaultPremiumItems('hosted-tier-1'),
        browserDiscountable: true,
        note: 'Dedicated cloud node with 99.9% uptime SLA & SOC2 Type II compliance',
      },
    ],
  },
  {
    id: 'onPremPlanBox',
    title: 'On-prem',
    badge: 'Self-hosted',
    iconName: 'Server',
    selectedTierId: 'tier-onprem-1',
    tiers: [
      {
        id: 'tier-onprem-1',
        prefix: 'OnPrem',
        label: 'Tier 1 (Enterprise)',
        deviceCost: 3000,
        deviceQty: 0,
        customerDeviceQty: 0,
        deviceDiscountable: true,
        browserCost: 1500,
        browserQty: 0,
        premiumItems: defaultPremiumItems('onprem-tier-1'),
        browserDiscountable: true,
        note: 'Air-gapped deployment with customer-managed encryption keys',
      },
    ],
  },
  {
    id: 'hybridPlanBox',
    title: 'Hybrid',
    badge: 'Hybrid',
    iconName: 'Layers',
    selectedTierId: 'tier-hybrid-1',
    tiers: [
      {
        id: 'tier-hybrid-1',
        prefix: 'Hybrid',
        label: 'Tier 1 (Hybrid)',
        deviceCost: 3000,
        deviceQty: 0,
        customerDeviceQty: 0,
        deviceDiscountable: true,
        browserCost: 1500,
        browserQty: 0,
        browserDiscountable: true,
        premiumItems: defaultPremiumItems('hybrid-tier-1'),
        note: 'Workloads split between hosted services and customer-managed infrastructure',
      },
    ],
  },
];

export const DEFAULT_ADDONS: AddonItem[] = [
  {
    id: 'addon-cotester',
    label: 'AI (CoTester + Agent Studio)',
    iconName: 'Bot',
    cost: 3000,
    selected: false,
    category: 'AI Automation',
    qty: 1,
    discountable: true,
  },
  {
    id: 'addon-scriptless',
    label: 'Audio (Scriptless Record & Playback)',
    iconName: 'PlayCircle',
    cost: 1000,
    selected: false,
    category: 'Test Execution',
    qty: 1,
    discountable: true,
  },
  {
    id: 'addon-visual-api',
    label: 'Visual Testing + API Automation',
    iconName: 'Eye',
    cost: 2500,
    selected: false,
    category: 'Quality Suite',
    qty: 1,
    discountable: true,
  },
  {
    id: 'addon-load',
    label: 'Load & Performance Testing',
    iconName: 'TrendingUp',
    cost: 4000,
    selected: false,
    category: 'Performance',
    qty: 1,
    discountable: true,
  },
  {
    id: 'addon-accessibility',
    label: 'WCAG 2.1 Accessibility Suite',
    iconName: 'Accessibility',
    cost: 1000,
    selected: false,
    category: 'Compliance',
    qty: 1,
    discountable: true,
  },
  {
    id: 'addon-pos-kiosk',
    label: 'POS / KIOSK devices & scanners',
    iconName: 'ScanBarcode',
    cost: 0,
    selected: false,
    category: 'Annual per unit · set rate',
    qty: 1,
    discountable: true,
  },
];

export const DEFAULT_SERVICES: CustomServiceItem[] = [
  {
    id: 'service-implementation',
    description: 'Enterprise Onboarding & CI/CD Pipeline Integration',
    cost: 2500,
    qty: 1,
    billingType: 'one-time',
    discountable: true,
  },
];

export const DEFAULT_DISCOUNT: DiscountSettings = {
  rate: 0,
  type: 'percentage',
  flatAmount: 0,
  billingCycle: 'annual',
  commitmentYears: 1,
  paymentSchedule: 'Annually',
};

export const DEFAULT_DISCLAIMER = `+ Premium 24/7 dedicated support and an assigned Solutions Engineer are included with annual subscription packages.
+ License counts are scalable mid-term with pro-rated billing.
+ Security & Infrastructure: 99.9% SLA Guarantee, SOC2 Type II Certified, ISO 27001, Single Sign-On (SAML/Okta).

PRIVATE & CONFIDENTIAL NOTICE
This pricing quote contains proprietary information intended solely for the recipient organization. Prices listed are net values in the chosen currency and valid for 30 days from issue date.`;

export function buildDefaultOrderInstructions(commercialTerms: string): string {
  return commercialTerms.trim();
}

export const INITIAL_QUOTE_STATE: QuoteData = {
  schemaVersion: 2,
  id: 'quote-default-1',
  title: 'Standard TestGrid Enterprise Quote',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  customerInfo: DEFAULT_CUSTOMER,
  plans: DEFAULT_PLANS,
  addons: DEFAULT_ADDONS,
  customServices: DEFAULT_SERVICES,
  discountSettings: DEFAULT_DISCOUNT,
  watermarkSettings: DEFAULT_WATERMARK,
  disclaimerNotice: DEFAULT_DISCLAIMER,
  notes: '',
  taxRate: 0,
  discountApprovedBy: '',
  salesOrder: {
    id: 'order-default-1',
    sourceQuoteId: 'quote-default-1',
    orderNumber: 'TG-SO-2026-8041',
    deploymentPlanId: 'hostedPlanBox',
    deploymentTierId: 'tier-hosted-1',
    orderDate: new Date().toISOString().split('T')[0],
    purchaseOrderNumber: '',
    paymentTerms: DEFAULT_CUSTOMER.paymentTerms,
    billingAddress: '',
    serviceAddress: '',
    instructions: buildDefaultOrderInstructions(DEFAULT_DISCLAIMER),
  },
  showAddonsSection: true,
  showServicesSection: true,
  creatorContactInfo: DEFAULT_CREATOR_INFO,
  excludedLineItemIds: [],
};

export const SAMPLE_TEMPLATES: { name: string; description: string; data: Partial<QuoteData> }[] = [
  {
    name: 'Enterprise Cloud Package',
    description: '10 Device licenses + 20 Browser licenses + AI CoTester & Performance Add-ons',
    data: {
      customerInfo: {
        ...DEFAULT_CUSTOMER,
        companyName: 'TestGrid Labs Inc.',
        customerName: 'Global Fintech Corp',
        customerOrganization: 'Global Fintech Corp',
      },
      plans: [
        {
          id: 'hostedPlanBox',
          title: 'Hosted Private Cloud',
          badge: 'Private Cloud',
          iconName: 'Cloud',
          tiers: [
            {
              id: 'tier-cloud-ent',
              prefix: 'Hosted',
              label: 'Enterprise Tier',
              deviceCost: 3000,
              deviceQty: 5,
              browserCost: 1500,
              browserQty: 10,
              note: 'High-availability dedicated device rack',
            },
          ],
        },
      ],
      addons: DEFAULT_ADDONS.map((a) =>
        a.id === 'addon-cotester' || a.id === 'addon-load' ? { ...a, selected: true } : a
      ),
      discountSettings: {
        rate: 0,
        type: 'percentage',
        flatAmount: 0,
        billingCycle: 'annual',
      },
    },
  },
  {
    name: 'On-Premise Banking Starter',
    description: 'Self-hosted air-gapped setup with POS/KIOSK and Accessibility features',
    data: {
      customerInfo: {
        ...DEFAULT_CUSTOMER,
        companyName: 'TestGrid Labs Inc.',
        customerName: 'First National Bank',
        customerOrganization: 'First National Bank',
      },
      plans: [
        {
          id: 'onPremPlanBox',
          title: 'On-Premise',
          badge: 'Self-hosted',
          iconName: 'Server',
          tiers: [
            {
              id: 'tier-onprem-bank',
              prefix: 'OnPrem',
              label: 'Secure Vault Tier',
              deviceCost: 3000,
              deviceQty: 4,
              browserCost: 1500,
              browserQty: 8,
              note: 'Deployed on-prem behind bank firewall',
            },
          ],
        },
      ],
      addons: DEFAULT_ADDONS.map((a) =>
        a.id === 'addon-pos-kiosk' || a.id === 'addon-accessibility' ? { ...a, selected: true } : a
      ),
      discountSettings: {
        rate: 0,
        type: 'percentage',
        flatAmount: 0,
        billingCycle: 'annual',
      },
    },
  },
  {
    name: 'Hybrid AI Test Automation',
    description: 'Hosted + On-Premise hybrid setup with full AI suite',
    data: {
      customerInfo: {
        ...DEFAULT_CUSTOMER,
        companyName: 'TestGrid Labs Inc.',
        customerName: 'OmniHealth Technologies',
        customerOrganization: 'OmniHealth Technologies',
      },
      plans: DEFAULT_PLANS.map((plan, idx) => ({
        ...plan,
        tiers: plan.tiers.map((tier) => ({
          ...tier,
          deviceQty: idx === 0 ? 3 : 2,
          browserQty: idx === 0 ? 6 : 4,
        })),
      })),
      addons: DEFAULT_ADDONS.map((a) =>
        a.id === 'addon-cotester' || a.id === 'addon-scriptless' || a.id === 'addon-visual-api'
          ? { ...a, selected: true }
          : a
      ),
      discountSettings: {
        rate: 0,
        type: 'percentage',
        flatAmount: 0,
        billingCycle: 'annual',
      },
    },
  },
];
