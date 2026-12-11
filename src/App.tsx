import { useState, useEffect } from 'react';
import { QuoteData, WatermarkSettings, QuoteCustomerInfo, PlanColumn, AddonItem, CustomServiceItem, DiscountSettings, SalesOrderData } from './types';
import { buildDefaultOrderInstructions, defaultPremiumItems, DEFAULT_PLANS, INITIAL_QUOTE_STATE } from './data/defaults';
import { calculateQuoteLineItems, formatCurrencyVal, getSelectedTierId, toQuoteCurrency } from './utils/exportUtils';
import { Navbar } from './components/Navbar';
import { CustomerHeader } from './components/CustomerHeader';
import { TierSection } from './components/TierSection';
import { CustomServicesSection } from './components/CustomServicesSection';
import { LineItemsSummary } from './components/LineItemsSummary';
import { WatermarkConfigModal } from './components/WatermarkConfigModal';
import { QuoteHistoryModal } from './components/QuoteHistoryModal';
import { SalesOrderTab } from './components/SalesOrderTab';
import { PdfPreviewModal } from './components/PdfPreviewModal';
import { Building2, FileText, Layers3, BriefcaseBusiness, SlidersHorizontal, ChevronRight, ClipboardList } from 'lucide-react';

type WorkspaceSection = 'customer' | 'deployment' | 'services' | 'commercial' | 'sales-order';

function QuoteSummaryPanel({ quote, options, servicesOriginal, servicesDiscount, servicesTax, servicesTotal, currencyCode, activePlanId, onPlanSelect, onPreview }: {
  quote: QuoteData;
  options: ReturnType<typeof calculateQuoteLineItems>['deploymentTotals'];
  servicesOriginal: number;
  servicesDiscount: number;
  servicesTax: number;
  servicesTotal: number;
  currencyCode: string;
  activePlanId: string;
  onPlanSelect: (planId: string) => void;
  onPreview: () => void;
}) {
  const plans = quote.plans.filter((plan) => !plan.hidden);
  const activePlan = plans.find((plan) => plan.id === activePlanId) || plans[0];
  const activeOption = options.find((option) => option.planId === activePlan?.id && option.tierId === getSelectedTierId(activePlan));
  const platformTotal = activeOption?.lineItems.filter((item) => item.type !== 'addon').reduce((sum, item) => sum + item.totalOriginal, 0) || 0;
  const premiumTotal = activeOption?.lineItems.filter((item) => item.type === 'addon').reduce((sum, item) => sum + item.totalOriginal, 0) || 0;
  const discount = (activeOption?.discountAmount || 0) + servicesDiscount;
  const tax = (activeOption?.taxAmount || 0) + servicesTax;
  const total = (activeOption?.annualTotal || 0) + servicesTotal;
  return <aside className="cpq-summary xl:sticky xl:top-[106px] xl:max-h-[calc(100vh-124px)] xl:self-start" aria-label="Quote summary">
    <div className="cpq-summary-heading"><h2 className="text-sm font-semibold text-white">Commercial summary</h2><span className="rounded-full bg-white/10 px-2 py-1 text-[10px] font-semibold uppercase text-slate-200">Annual</span></div>
    <p className="mt-1 truncate text-xs text-slate-500">{activePlan?.title || 'No deployment selected'} · {activeOption?.tierLabel || 'No tier selected'}</p>
    <div className="mt-5 space-y-3 text-xs">
      <SummaryRow label="Platform licenses" value={platformTotal} currencyCode={currencyCode} />
      <SummaryRow label="Premium features" value={premiumTotal} currencyCode={currencyCode} />
      <SummaryRow label="Professional services" value={servicesOriginal} currencyCode={currencyCode} />
      {discount > 0 && <SummaryRow label={`Discount · ${quote.discountSettings.rate}%`} value={-discount} currencyCode={currencyCode} />}
      <SummaryRow label={`Tax · ${quote.taxRate || 0}%`} value={tax} currencyCode={currencyCode} />
    </div>
    <div className="my-4 border-t border-slate-200" />
    <p className="text-xs font-medium text-slate-500">Annual contract value</p><p className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">{formatCurrencyVal(total, currencyCode)}</p>
    <button type="button" onClick={onPreview} className="cpq-primary-button mt-5 w-full"><FileText className="h-4 w-4" /> Preview proposal</button>
    <div className="mt-5 border-t border-slate-200 pt-4"><p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Deployment options</p><div className="space-y-1.5">{plans.map((plan) => {
      const option = options.find((candidate) => candidate.planId === plan.id && candidate.tierId === getSelectedTierId(plan));
      const value = (option?.annualTotal || 0) + servicesTotal;
      return <button key={plan.id} type="button" onClick={() => onPlanSelect(plan.id)} className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs ${activePlan?.id === plan.id ? 'bg-indigo-50 text-indigo-900' : 'text-slate-600 hover:bg-slate-50'}`}><span className="min-w-0 truncate">{plan.title} · {option?.tierLabel}</span><span className="shrink-0 font-semibold">{formatCurrencyVal(value, currencyCode)}</span></button>;
    })}</div></div>
    {quote.discountSettings.rate > 20 && quote.discountApprovedBy?.trim().toLowerCase() !== 'jeff fleishman' && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">Discount above 20% needs Jeff Fleishman’s approval.</p>}
  </aside>;
}

function SummaryRow({ label, value, currencyCode }: { label: string; value: number; currencyCode: string }) {
  return <div className="flex items-start justify-between gap-3 text-slate-600"><span>{label}</span><span className={`shrink-0 font-medium ${value < 0 ? 'text-emerald-700' : 'text-slate-900'}`}>{value < 0 ? '−' : ''}{formatCurrencyVal(Math.abs(value), currencyCode)}</span></div>;
}

function createOrderFromQuote(quote: QuoteData, forceNew = false): SalesOrderData {
  if (quote.salesOrder && !forceNew) {
    const legacyOrder = quote.salesOrder as SalesOrderData & { invoiceNumber?: string };
    const deploymentPlanId = quote.salesOrder.deploymentPlanId || quote.plans[0]?.id;
    const defaultTierId = quote.plans.find((plan) => plan.id === deploymentPlanId)?.selectedTierId || quote.plans.find((plan) => plan.id === deploymentPlanId)?.tiers[0]?.id;
    return { ...quote.salesOrder, orderNumber: quote.salesOrder.orderNumber || legacyOrder.invoiceNumber || `TG-SO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`, deploymentPlanId, deploymentTierId: quote.salesOrder.deploymentTierId || defaultTierId };
  }

  return {
    id: `order-${quote.id}`,
    sourceQuoteId: quote.id,
    orderNumber: `TG-SO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    deploymentPlanId: quote.plans[0]?.id,
    deploymentTierId: quote.plans[0]?.selectedTierId || quote.plans[0]?.tiers[0]?.id,
    orderDate: new Date().toISOString().split('T')[0],
    purchaseOrderNumber: 'Pending',
    paymentTerms: quote.customerInfo.paymentTerms || 'Net 30 Days',
    billingAddress: '',
    serviceAddress: '',
    instructions: buildDefaultOrderInstructions(quote.disclaimerNotice),
  };
}

function migratePlanPremiumItems(planId: string, legacyItems: AddonItem[] = []) {
  const defaults = defaultPremiumItems(planId);
  const legacyLinks: Record<string, { ids: string[]; oldPrice: number }> = {
    'ai-seats': { ids: ['addon-cotester'], oldPrice: 5000 },
    'audio-devices': { ids: ['addon-scriptless'], oldPrice: 3500 },
    accessibility: { ids: ['addon-accessibility'], oldPrice: 2000 },
    'visual-api': { ids: ['addon-visual-api'], oldPrice: 2500 },
    'pos-kiosk': { ids: ['addon-security', 'addon-pos-kiosk'], oldPrice: 4500 },
    'load-vus': { ids: ['addon-load'], oldPrice: 4000 },
  };
  const migrated = defaults.map((item) => {
    const suffix = item.id.slice(item.id.lastIndexOf('-') + 1);
    const logicalKey = item.id.endsWith('-ai-seats') ? 'ai-seats' : item.id.endsWith('-audio-devices') ? 'audio-devices' : item.id.endsWith('-visual-api') ? 'visual-api' : item.id.endsWith('-load-vus') ? 'load-vus' : item.id.endsWith('-pos-kiosk') ? 'pos-kiosk' : suffix;
    const mapping = legacyLinks[logicalKey];
    const oldItem = legacyItems.find((candidate) => candidate.id.endsWith(`-${logicalKey}`) || (logicalKey === 'pos-kiosk' && candidate.id.endsWith('-security')) || mapping?.ids.includes(candidate.id));
    if (!oldItem) return item;
    return {
      ...item,
      selected: oldItem.selected,
      qty: oldItem.qty,
      cost: logicalKey === 'pos-kiosk' || oldItem.cost === mapping?.oldPrice ? item.cost : oldItem.cost,
    };
  });
  const known = new Set(Object.values(legacyLinks).flatMap((mapping) => mapping.ids));
  const mappedSuffixes = ['-ai-seats', '-audio-devices', '-accessibility', '-visual-api', '-pos-kiosk', '-load-vus', '-tokens', '-security'];
  const custom = legacyItems.filter((item) => !known.has(item.id) && !mappedSuffixes.some((suffix) => item.id.endsWith(suffix))).map((item) => ({ ...item, id: `${planId}-${item.id}` }));
  return [...migrated, ...custom];
}

function normalizeQuote(quote: QuoteData): QuoteData {
  const salesOrder = createOrderFromQuote(quote);
  const sourcePlans = quote.plans?.length ? quote.plans : DEFAULT_PLANS;
  const hasHybrid = sourcePlans.some((plan) => plan.id === 'hybridPlanBox');
  const migrationPlans = (quote.schemaVersion || 0) < 2 && !hasHybrid
    ? [...sourcePlans, structuredClone(DEFAULT_PLANS.find((plan) => plan.id === 'hybridPlanBox')!)]
    : sourcePlans;
  return {
    ...quote,
    schemaVersion: 2,
    discountSettings: { ...quote.discountSettings, billingCycle: 'annual', paymentSchedule: 'Annually' },
    taxRate: quote.taxRate ?? 0,
    discountApprovedBy: quote.discountApprovedBy || '',
    plans: migrationPlans.map((plan) => {
      const legacyItems = migratePlanPremiumItems(plan.id, plan.premiumItems || quote.addons || []);
      const selectedTierId = plan.selectedTierId || plan.tiers[0]?.id;
      const standardTitle: Record<string, { legacy: string[]; title: string }> = {
        hostedPlanBox: { legacy: ['Hosted Private Cloud', 'Hosted Private Cloud · Private Cloud'], title: 'Private Cloud' },
        onPremPlanBox: { legacy: ['On-Premise', 'On-Premise · Self-hosted'], title: 'On-prem' },
        hybridPlanBox: { legacy: ['Hybrid Deployment', 'Hybrid Deployment · Hybrid'], title: 'Hybrid' },
      };
      const standard = standardTitle[plan.id];
      return {
        ...plan,
        title: standard?.legacy.includes(plan.title) ? standard.title : plan.title,
        premiumItems: undefined,
        tiers: plan.tiers.map((tier) => ({
          ...tier,
          customerDeviceQty: tier.customerDeviceQty ?? 0,
          customerDeviceCost: tier.customerDeviceCost ?? 1000,
          premiumItems: tier.premiumItems || (tier.id === selectedTierId ? legacyItems : defaultPremiumItems(tier.id)),
        })),
      };
    }),
    salesOrder: {
      ...salesOrder,
      sourceQuoteId: quote.id,
      instructions: salesOrder.instructions || buildDefaultOrderInstructions(quote.disclaimerNotice),
    },
  };
}

export default function App() {
  const [quote, setQuote] = useState<QuoteData>(() => ({
    ...INITIAL_QUOTE_STATE,
    id: `quote-${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    plans: structuredClone(INITIAL_QUOTE_STATE.plans),
    addons: structuredClone(INITIAL_QUOTE_STATE.addons),
    customServices: [],
    customerInfo: { ...INITIAL_QUOTE_STATE.customerInfo, date: new Date().toISOString().slice(0, 10) },
  }));

  const [isWatermarkModalOpen, setIsWatermarkModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('deployment');
  const [activePlanId, setActivePlanId] = useState(() => DEFAULT_PLANS[0]?.id || '');
  const [pdfPreviewType, setPdfPreviewType] = useState<'quote' | 'order' | null>(null);

  // Auto-save active state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('testgrid_active_quote', JSON.stringify(quote));
    } catch {
      // quota
    }
  }, [quote]);

  // Handlers for state mutation
  const handleUpdateCustomerInfo = (customerInfo: QuoteCustomerInfo) => {
    setQuote((prev) => ({ ...prev, customerInfo, updatedAt: new Date().toISOString() }));
  };

  const handleUpdatePlans = (plans: PlanColumn[]) => {
    setQuote((prev) => {
      let salesOrder = prev.salesOrder;
      if (salesOrder?.deploymentPlanId) {
        const priorPlan = prev.plans.find((plan) => plan.id === salesOrder?.deploymentPlanId);
        const updatedPlan = plans.find((plan) => plan.id === salesOrder?.deploymentPlanId);
        if (priorPlan && updatedPlan && salesOrder.deploymentTierId === priorPlan.selectedTierId && updatedPlan.selectedTierId) {
          salesOrder = { ...salesOrder, deploymentTierId: updatedPlan.selectedTierId };
        }
      }
      return { ...prev, plans, salesOrder, updatedAt: new Date().toISOString() };
    });
  };

  const handleUpdateAddons = (addons: AddonItem[]) => {
    setQuote((prev) => ({ ...prev, addons, updatedAt: new Date().toISOString() }));
  };

  const handleUpdateCustomServices = (customServices: CustomServiceItem[]) => {
    setQuote((prev) => ({ ...prev, customServices, updatedAt: new Date().toISOString() }));
  };

  const handleUpdateDiscount = (discountSettings: DiscountSettings) => {
    setQuote((prev) => ({ ...prev, discountSettings, updatedAt: new Date().toISOString() }));
  };

  const handleUpdateDisclaimer = (disclaimerNotice: string) => {
    setQuote((prev) => {
      const priorOrderInstructions = buildDefaultOrderInstructions(prev.disclaimerNotice);
      const orderInstructionsFollowQuote =
        !prev.salesOrder?.instructions.trim() ||
        prev.salesOrder.instructions === priorOrderInstructions;

      return {
        ...prev,
        disclaimerNotice,
        salesOrder: orderInstructionsFollowQuote
          ? {
              ...(prev.salesOrder || createOrderFromQuote(prev)),
              instructions: buildDefaultOrderInstructions(disclaimerNotice),
            }
          : prev.salesOrder,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleUpdateWatermark = (watermarkSettings: WatermarkSettings) => {
    setQuote((prev) => ({ ...prev, watermarkSettings, updatedAt: new Date().toISOString() }));
  };

  const handleExcludeLineItem = (itemId: string) => {
    setQuote((prev) => {
      const current = prev.excludedLineItemIds || [];
      const updated = current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId];
      return { ...prev, excludedLineItemIds: updated, updatedAt: new Date().toISOString() };
    });
  };

  const handleUpdateCreatorInfo = (creatorContactInfo: any) => {
    setQuote((prev) => ({ ...prev, creatorContactInfo, updatedAt: new Date().toISOString() }));
  };

  const handleToggleAddonsSection = () => {
    setQuote((prev) => ({
      ...prev,
      showAddonsSection: prev.showAddonsSection === false ? true : false,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleServicesSection = () => {
    setQuote((prev) => ({
      ...prev,
      showServicesSection: prev.showServicesSection === false ? true : false,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleCurrencyChange = (code: string) => {
    setQuote((prev) => ({
      ...prev,
      customerInfo: { ...prev.customerInfo, currency: code },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleResetQuote = () => {
    const freshQuote: QuoteData = {
      ...INITIAL_QUOTE_STATE,
      id: `quote-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      customerInfo: {
        ...INITIAL_QUOTE_STATE.customerInfo,
        date: new Date().toISOString().split('T')[0],
        quoteNumber: `TG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      },
    };
    freshQuote.salesOrder = createOrderFromQuote(freshQuote, true);
    setQuote(freshQuote);
  };

  const currencySymbol = ({ USD: '$', AED: 'د.إ', EUR: '€', GBP: '£', INR: '₹' } as Record<string, string>)[quote.customerInfo.currency] || '$';

  const quoteCalc = calculateQuoteLineItems(quote);
  const navItems = [
    { id: 'customer' as const, label: 'Customer details', icon: Building2 },
    { id: 'deployment' as const, label: 'Deployment', icon: Layers3 },
    { id: 'services' as const, label: 'Professional services', icon: BriefcaseBusiness },
    { id: 'commercial' as const, label: 'Commercial terms', icon: SlidersHorizontal },
    { id: 'sales-order' as const, label: 'Sales order', icon: ClipboardList },
  ];
  const currentSection = navItems.find((item) => item.id === activeSection)!;
  const changeSection = (id: WorkspaceSection) => { setActiveSection(id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const publishHubSpotPullLink = async () => {
    const calc = calculateQuoteLineItems(quote);
    const currentCurrency = quote.customerInfo.currency || 'USD';
    const response = await fetch('/api/quotes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quote, summary: {
      quoteNumber: quote.customerInfo.quoteNumber,
      customer: { name: quote.customerInfo.customerName, organization: quote.customerInfo.customerOrganization, email: quote.customerInfo.customerEmail },
      currency: currentCurrency, billingPeriod: 'annual', contractYears: calc.commitmentYears,
      discountPercent: quote.discountSettings.rate || 0, taxPercent: quote.taxRate || 0,
      annualTotal: null, taxAmount: null, multiYearTotal: null,
      deploymentOptions: calc.deploymentTotals.map((option) => ({ optionId: option.optionId, deploymentId: option.planId, deployment: option.title, tier: option.tierLabel, subtotal: toQuoteCurrency(option.subtotalDiscounted, currentCurrency), tax: toQuoteCurrency(option.taxAmount, currentCurrency), annualTotal: toQuoteCurrency(option.annualTotal + calc.serviceAnnualTotal, currentCurrency), multiYearTotal: toQuoteCurrency((option.annualTotal + calc.serviceAnnualTotal) * calc.commitmentYears, currentCurrency), lineItems: option.lineItems.map((item) => ({ id: item.id, name: item.label, quantity: item.qty, annualAmount: toQuoteCurrency(item.totalDiscounted, currentCurrency) })) })),
      professionalServices: { subtotal: toQuoteCurrency(calc.serviceSubtotalDiscounted, currentCurrency), tax: toQuoteCurrency(calc.serviceTaxAmount, currentCurrency), annualTotal: toQuoteCurrency(calc.serviceAnnualTotal, currentCurrency), lineItems: calc.serviceLineItems.map((item) => ({ id: item.id, name: item.label, quantity: item.qty, annualAmount: toQuoteCurrency(item.totalDiscounted, currentCurrency) })) },
      lineItems: calc.lineItems.map((item) => ({ id: item.id, name: item.label, quantity: item.qty, unitPrice: toQuoteCurrency(item.unitCostDiscounted, currentCurrency), annualAmount: toQuoteCurrency(item.totalDiscounted, currentCurrency) })),
      salesOrder: quote.salesOrder || null,
    } }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not publish this order.');
    return result.pullUrl as string;
  };

  return (
    <div className="cpq-app min-h-screen bg-[#f5f7fa] text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-950">
      <Navbar watermarkSettings={quote.watermarkSettings} onOpenWatermarkModal={() => setIsWatermarkModalOpen(true)} onOpenHistoryModal={() => setIsHistoryModalOpen(true)} selectedCurrency={quote.customerInfo.currency || 'USD'} onCurrencyChange={handleCurrencyChange} onResetQuote={handleResetQuote} />
      <main className="cpq-shell mx-auto grid w-full max-w-[1760px] grid-cols-1 gap-5 px-4 py-5 sm:px-6 xl:grid-cols-[204px_minmax(0,1fr)_304px] xl:gap-6 xl:px-7 xl:py-7">
        <aside className="cpq-sidebar xl:sticky xl:top-[106px] xl:max-h-[calc(100vh-124px)] xl:self-start" aria-label="Quote workspace navigation">
          <div className="hidden xl:block">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[.12em] text-slate-400">Workspace</p>
            <nav className="space-y-1">{navItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => changeSection(id)} aria-current={activeSection === id ? 'page' : undefined} className={`cpq-nav-item ${activeSection === id ? 'is-active' : ''}`}><Icon className="h-4 w-4 shrink-0" /><span>{label}</span></button>)}</nav>
            <div className="my-4 border-t border-white/10" />
            <button type="button" onClick={() => setPdfPreviewType('quote')} className="cpq-nav-item"><FileText className="h-4 w-4" /><span>Proposal preview</span></button>
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[.06] px-3 py-3 text-xs leading-5 text-slate-300"><span className="mb-1 block font-semibold text-white">Annual billing</span>Deployment options are priced separately.</div>
          </div>
          <nav className="cpq-mobile-nav flex gap-2 overflow-x-auto xl:hidden" aria-label="Workspace sections">{navItems.map(({ id, label }) => <button key={id} type="button" onClick={() => changeSection(id)} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${activeSection === id ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'}`}>{label}</button>)}<button type="button" onClick={() => setPdfPreviewType('quote')} className="shrink-0 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-600">Proposal preview</button></nav>
        </aside>

        <section className="cpq-workspace min-w-0" aria-labelledby="workspace-title">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="min-w-0"><p className="text-xs font-medium text-slate-500">Proposal Studio <span className="px-1.5 text-slate-300">/</span>{currentSection.label}</p><h1 id="workspace-title" className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">{activeSection === 'deployment' ? 'Deployment configuration' : activeSection === 'customer' ? 'Customer details' : activeSection === 'services' ? 'Professional services' : activeSection === 'commercial' ? 'Commercial terms' : 'Sales order'}</h1><p className="mt-1 text-sm text-slate-600">{activeSection === 'deployment' ? 'Configure annual licenses and premium features.' : activeSection === 'customer' ? 'Set proposal, customer and account details.' : activeSection === 'services' ? 'Add implementation and consulting services.' : activeSection === 'commercial' ? 'Review pricing, discounts, tax and export options.' : 'Convert this proposal into a customer sales order.'}</p></div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">{quote.customerInfo.quoteNumber || 'Draft proposal'}</span>
          </div>
          <div className="min-w-0">
            {activeSection === 'customer' && <CustomerHeader customerInfo={quote.customerInfo} onChangeCustomerInfo={handleUpdateCustomerInfo} />}
            {activeSection === 'deployment' && <TierSection plans={quote.plans} onChangePlans={handleUpdatePlans} currencySymbol={currencySymbol} currencyCode={quote.customerInfo.currency || 'USD'} activePlanId={activePlanId} onActivePlanChange={setActivePlanId} />}
            {activeSection === 'services' && (quote.showServicesSection !== false ? <CustomServicesSection services={quote.customServices} onChangeServices={handleUpdateCustomServices} currencySymbol={currencySymbol} currencyCode={quote.customerInfo.currency || 'USD'} onRemoveSection={handleToggleServicesSection} /> : <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-5"><span className="text-sm text-slate-600">Professional services are hidden.</span><button type="button" onClick={handleToggleServicesSection} className="cpq-secondary-button">Restore services</button></div>)}
            {activeSection === 'commercial' && <LineItemsSummary quote={quote} onChangeDiscount={handleUpdateDiscount} onChangeDisclaimer={handleUpdateDisclaimer} onChangeCustomerInfo={handleUpdateCustomerInfo} onChangeCreatorInfo={handleUpdateCreatorInfo} onExcludeLineItem={handleExcludeLineItem} onOpenPdfPreview={() => setPdfPreviewType('quote')} currencyCode={quote.customerInfo.currency || 'USD'} taxRate={quote.taxRate || 0} discountApprovedBy={quote.discountApprovedBy || ''} onChangeTaxRate={(taxRate) => setQuote((prev) => ({ ...prev, taxRate, updatedAt: new Date().toISOString() }))} onChangeDiscountApprovedBy={(discountApprovedBy) => setQuote((prev) => ({ ...prev, discountApprovedBy, updatedAt: new Date().toISOString() }))} />}
            {activeSection === 'sales-order' && <SalesOrderTab quote={quote} order={quote.salesOrder || createOrderFromQuote(quote)} onOpenPdfPreview={() => setPdfPreviewType('order')} onPublishHubSpot={publishHubSpotPullLink} onChangeOrder={(salesOrder) => setQuote((prev) => ({ ...prev, salesOrder, updatedAt: new Date().toISOString() }))} />}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4"><span className="text-xs text-slate-500">Changes save automatically in this browser.</span><button type="button" onClick={() => changeSection(activeSection === 'customer' ? 'deployment' : activeSection === 'deployment' ? 'services' : activeSection === 'services' ? 'commercial' : activeSection === 'commercial' ? 'sales-order' : 'customer')} className="cpq-next-button">{activeSection === 'sales-order' ? 'Back to customer details' : `Continue to ${activeSection === 'customer' ? 'deployment' : activeSection === 'deployment' ? 'services' : activeSection === 'services' ? 'commercial terms' : 'sales order'}`}<ChevronRight className="h-4 w-4" /></button></div>
        </section>

        <QuoteSummaryPanel quote={quote} options={quoteCalc.deploymentTotals} servicesOriginal={quoteCalc.serviceSubtotalOriginal} servicesDiscount={quoteCalc.serviceDiscountAmount} servicesTax={quoteCalc.serviceTaxAmount} servicesTotal={quoteCalc.serviceAnnualTotal} currencyCode={quote.customerInfo.currency || 'USD'} activePlanId={activePlanId} onPlanSelect={(planId) => { setActivePlanId(planId); setActiveSection('deployment'); }} onPreview={() => setPdfPreviewType('quote')} />
      </main>
      {/* Modals */}
      <WatermarkConfigModal
        isOpen={isWatermarkModalOpen}
        onClose={() => setIsWatermarkModalOpen(false)}
        settings={quote.watermarkSettings}
        onChange={handleUpdateWatermark}
      />

      <QuoteHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        currentQuote={quote}
        onLoadQuote={(q) => setQuote(normalizeQuote(q))}
      />
      <PdfPreviewModal
        quote={quote}
        type={pdfPreviewType}
        onClose={() => setPdfPreviewType(null)}
      />
    </div>
  );
}
