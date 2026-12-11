import { QuoteData, QuoteCalculatedLineItem, CreatorContactInfo } from '../types';
import { CURRENCIES, FX_RATE_DATE } from '../data/defaults';
import { formatQuantity, parseQuantity, quantityNumber } from './quantity';

export function getSelectedTierId(plan: QuoteData['plans'][number]): string | undefined {
  if (plan.selectedTierId && plan.tiers.some((tier) => tier.id === plan.selectedTierId)) {
    return plan.selectedTierId;
  }

  return (
      plan.tiers.find(
      (tier) => quantityNumber(tier.deviceQty) > 0 || quantityNumber(tier.browserQty) > 0 || String(tier.deviceQty).toLowerCase() === 'unlimited' || String(tier.browserQty).toLowerCase() === 'unlimited' || (tier.concurrentQty || 0) > 0
    )?.id || plan.tiers[0]?.id
  );
}

export function getQuotePricingIssues(quote: QuoteData, deploymentPlanId?: string, deploymentTierId?: string): string[] {
  const issues: string[] = [];
  for (const plan of quote.plans || []) {
    if (deploymentPlanId && plan.id !== deploymentPlanId) continue;
    if (plan.hidden) continue;
    for (const tier of plan.tiers.filter((item) => !deploymentTierId || item.id === deploymentTierId)) {
      for (const [label, quantity, packagePrice] of [
        ['device licenses', tier.deviceQty, tier.deviceUnlimitedAnnualPrice],
        ['customer-supplied device licenses', tier.customerDeviceQty ?? 0, tier.customerDeviceUnlimitedAnnualPrice],
        ['browser licenses', tier.browserQty, tier.browserUnlimitedAnnualPrice],
      ] as const) {
        const raw = String(quantity).trim();
        const parsedQuantity = parseQuantity(raw);
        if (raw && raw.toLowerCase() !== 'unlimited' && (typeof parsedQuantity !== 'number' || parsedQuantity < 0)) {
          issues.push(`${plan.title}: enter a whole number or Unlimited for ${label}.`);
        }
        if (raw.toLowerCase() === 'unlimited' && !(packagePrice && packagePrice > 0)) {
          issues.push(`${plan.title}: set an annual package price for unlimited ${label}.`);
        }
      }
      for (const item of tier.premiumItems || (tier === plan.tiers[0] ? plan.premiumItems : undefined) || []) {
        if (!item.selected) continue;
        const raw = String(item.qty ?? '').trim();
        const unlimited = raw.toLowerCase() === 'unlimited';
        const parsedQuantity = parseQuantity(raw);
        const compactTokenQty = item.id.endsWith('-tokens') && /^\d+(?:\.\d+)?\s*[kmb]$/i.test(raw.replace(/,/g, ''));
        if (!unlimited && (!compactTokenQty && !/^\d+$/.test(raw.replace(/,/g, '')) || typeof parsedQuantity !== 'number' || parsedQuantity < 1)) {
          issues.push(`${plan.title} · ${tier.label} · ${item.label}: enter a quantity of at least 1 or Unlimited.`);
        }
        if (!unlimited && Number(raw) > 0 && !(item.cost > 0) && !item.id.endsWith('-tokens')) {
          issues.push(`${plan.title} · ${tier.label} · ${item.label}: enter an annual unit price.`);
        }
        if (unlimited && !item.id.endsWith('-tokens') && !(item.unlimitedAnnualPrice && item.unlimitedAnnualPrice > 0)) {
          issues.push(`${plan.title} · ${tier.label} · ${item.label}: set an annual package price for unlimited use.`);
        }
      }
    }
  }
  return issues;
}

export function getCurrencyRate(currencyCode: string): number {
  return CURRENCIES.find((currency) => currency.code === currencyCode)?.rateVsUSD || 1;
}

export function toQuoteCurrency(amountInUsd: number, currencyCode: string): number {
  return amountInUsd * getCurrencyRate(currencyCode);
}

export function toUsd(amountInQuoteCurrency: number, currencyCode: string): number {
  return amountInQuoteCurrency / getCurrencyRate(currencyCode);
}

// Utility currency formatter
export function formatCurrencyVal(amount: number, currencyCode: string = 'USD'): string {
  const currencyObj = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const symbol = currencyObj ? currencyObj.symbol : '$';
  amount = toQuoteCurrency(amount, currencyCode);
  return (
    symbol +
    ' ' +
    Math.round(amount).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
  );
}

// Convert Hex Color to RGB tuple for jsPDF
function hexToRgb(hex: string): [number, number, number] {
  let cleanHex = (hex || '#6366f1').replace('#', '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map((char) => char + char).join('');
  }
  const num = parseInt(cleanHex, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function calculateQuoteLineItems(quote: QuoteData): {
  lineItems: QuoteCalculatedLineItem[];
  subtotalOriginal: number;
  subtotalDiscounted: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  effectiveDiscountRate: number;
  annualValue: number;
  multiYearTotal: number;
  commitmentYears: number;
  paymentScheduleStr: string;
  annualInvoiceAmount: number;
  annualInvoiceLabel: string;
  deploymentTotals: Array<{
    optionId: string;
    planId: string;
    title: string;
    tierId: string;
    tierLabel: string;
    lineItems: QuoteCalculatedLineItem[];
    subtotalOriginal: number;
    discountAmount: number;
    subtotalDiscounted: number;
    taxAmount: number;
    annualTotal: number;
  }>;
  serviceLineItems: QuoteCalculatedLineItem[];
  serviceSubtotalOriginal: number;
  serviceDiscountAmount: number;
  serviceSubtotalDiscounted: number;
  serviceTaxAmount: number;
  serviceAnnualTotal: number;
} {
  const globalDiscountRate = (quote.discountSettings.rate || 0) / 100;
  const excludedSet = new Set(quote.excludedLineItemIds || []);
  const lineItems: QuoteCalculatedLineItem[] = [];

  let subtotalOriginal = 0;
  let subtotalDiscounted = 0;

  // Deployment options are calculated independently so a quote never presents them as one required purchase.
  const deploymentTotals: Array<{
    optionId: string; planId: string; title: string; tierId: string; tierLabel: string;
    lineItems: QuoteCalculatedLineItem[]; subtotalOriginal: number; discountAmount: number;
    subtotalDiscounted: number; taxAmount: number; annualTotal: number;
  }> = [];

  // Process tier pricing
  if (quote.plans) {
    quote.plans.forEach((plan) => {
      if (plan.hidden) return;
      const selectedTierId = getSelectedTierId(plan);
      plan.tiers.forEach((tier) => {
        const tierLineItems: QuoteCalculatedLineItem[] = [];
        const addTierLine = (line: QuoteCalculatedLineItem) => {
          tierLineItems.push(line);
          lineItems.push(line);
          subtotalOriginal += line.totalOriginal;
          subtotalDiscounted += line.totalDiscounted;
        };

        // TestGrid-supplied device licenses
        const deviceRawQty = String(tier.deviceQty ?? '').trim();
        const deviceUnlimited = deviceRawQty.toLowerCase() === 'unlimited';
        const deviceQty = quantityNumber(deviceRawQty);
        if (deviceUnlimited || deviceQty > 0) {
          const itemId = `${tier.id}-device`;
          if (!excludedSet.has(itemId)) {
            const isDiscountable = tier.deviceDiscountable !== false;
            const discountRate = isDiscountable ? globalDiscountRate : 0;

            const origUnit = deviceUnlimited ? (tier.deviceUnlimitedAnnualPrice || 0) : (tier.deviceCost || 0);
            const discUnit = origUnit * (1 - discountRate);
            const origTotal = deviceUnlimited ? origUnit : origUnit * deviceQty;
            const discTotal = origTotal * (1 - discountRate);

            addTierLine({
              id: itemId,
              type: 'tier-device',
              label: `${plan.title} · ${tier.label || 'Tier'} (Device ${deviceUnlimited ? 'Unlimited Package' : 'Licence(s)'})`,
              note: deviceUnlimited ? `Annual unlimited package price.${tier.note ? ` ${tier.note}` : ''}` : tier.note,
              qty: deviceUnlimited ? 'Unlimited' : deviceQty,
              unitCostOriginal: origUnit,
              unitCostDiscounted: discUnit,
              totalOriginal: origTotal,
              totalDiscounted: discTotal,
              isDiscountable,
              sourceRef: tier.id,
              planId: plan.id,
              tierId: tier.id,
            });
          }
        }

        // Customer-supplied devices are a separate line at the agreed $1,000 annual rate.
        const customerDeviceRawQty = String(tier.customerDeviceQty ?? '').trim();
        const customerDeviceUnlimited = customerDeviceRawQty.toLowerCase() === 'unlimited';
        const customerDeviceQty = quantityNumber(customerDeviceRawQty);
        if (customerDeviceUnlimited || customerDeviceQty > 0) {
          const itemId = `${tier.id}-customer-device`;
          if (!excludedSet.has(itemId)) {
            const origUnit = customerDeviceUnlimited ? (tier.customerDeviceUnlimitedAnnualPrice || 0) : (tier.customerDeviceCost ?? 1000);
            const discountRate = tier.deviceDiscountable === false ? 0 : globalDiscountRate;
            const totalOriginal = customerDeviceUnlimited ? origUnit : origUnit * customerDeviceQty;
            addTierLine({
              id: itemId, type: 'tier-device',
              label: `${plan.title} · ${tier.label || 'Tier'} (Customer-supplied device)`,
              note: 'Customer provides the device · $1,000 per device per year.',
              qty: customerDeviceUnlimited ? 'Unlimited' : customerDeviceQty, unitCostOriginal: origUnit,
              unitCostDiscounted: origUnit * (1 - discountRate),
              totalOriginal, totalDiscounted: totalOriginal * (1 - discountRate),
              isDiscountable: tier.deviceDiscountable !== false,
              sourceRef: tier.id, planId: plan.id, tierId: tier.id,
            });
          }
        }

        // Browser Licenses
        const browserRawQty = String(tier.browserQty ?? '').trim();
        const browserUnlimited = browserRawQty.toLowerCase() === 'unlimited';
        const browserQty = quantityNumber(browserRawQty);
        if (browserUnlimited || browserQty > 0) {
          const itemId = `${tier.id}-browser`;
          if (!excludedSet.has(itemId)) {
            const isDiscountable = tier.browserDiscountable !== false;
            const discountRate = isDiscountable ? globalDiscountRate : 0;

            const origUnit = browserUnlimited ? (tier.browserUnlimitedAnnualPrice || 0) : (tier.browserCost || 0);
            const discUnit = origUnit * (1 - discountRate);
            const origTotal = browserUnlimited ? origUnit : origUnit * browserQty;
            const discTotal = origTotal * (1 - discountRate);

            addTierLine({
              id: itemId,
              type: 'tier-browser',
              label: `${plan.title} · ${tier.label || 'Tier'} (Browser ${browserUnlimited ? 'Unlimited Package' : 'Licence(s)'})`,
              note: browserUnlimited ? `Annual unlimited package price.${tier.note ? ` ${tier.note}` : ''}` : tier.note,
              qty: browserUnlimited ? 'Unlimited' : browserQty,
              unitCostOriginal: origUnit,
              unitCostDiscounted: discUnit,
              totalOriginal: origTotal,
              totalDiscounted: discTotal,
              isDiscountable,
              sourceRef: tier.id,
              planId: plan.id,
              tierId: tier.id,
            });
          }
        }

        // Concurrent Channels
        if (tier.concurrentQty && tier.concurrentQty > 0) {
          const itemId = `${tier.id}-concurrent`;
          if (!excludedSet.has(itemId)) {
            const isDiscountable = tier.concurrentDiscountable !== false;
            const discountRate = isDiscountable ? globalDiscountRate : 0;

            const origUnit = tier.concurrentCost || 0;
            const discUnit = origUnit * (1 - discountRate);
            const origTotal = origUnit * tier.concurrentQty;
            const discTotal = discUnit * tier.concurrentQty;

            addTierLine({
              id: itemId,
              type: 'tier-concurrent',
              label: `${plan.title} · ${tier.label || 'Tier'} (Concurrent Channels)`,
              note: tier.note,
              qty: tier.concurrentQty,
              unitCostOriginal: origUnit,
              unitCostDiscounted: discUnit,
              totalOriginal: origTotal,
              totalDiscounted: discTotal,
              isDiscountable,
              sourceRef: tier.id,
              planId: plan.id,
              tierId: tier.id,
            });
          }
        }

        // Premium add-ons belong to their tier. Plan-level values are a legacy fallback for old saved quotes.
        const tierPremiumItems = tier.premiumItems || (tier === plan.tiers[0] ? plan.premiumItems : undefined) || [];
        tierPremiumItems.forEach((item) => {
          if (!item.selected || excludedSet.has(item.id)) return;
          const quantity = item.qty ?? 1;
          const unlimited = String(quantity).toLowerCase() === 'unlimited';
          const numericQty = quantityNumber(quantity);
          if (!unlimited && (!Number.isFinite(numericQty) || numericQty < 0)) return;
          const qty = unlimited ? 'Unlimited' : numericQty;
          const isDiscountable = item.discountable !== false;
          const discountRate = isDiscountable ? globalDiscountRate : 0;
          let origUnit = unlimited ? (item.unlimitedAnnualPrice || 0) : (item.cost || 0);
          const customerLlm = item.customerProvidedLlm && item.id.endsWith('-ai-seats');
          if (customerLlm) origUnit *= 0.5;
          const origTotal = unlimited ? origUnit : origUnit * numericQty;
          const discUnit = origUnit * (1 - discountRate);
          const discTotal = origTotal * (1 - discountRate);
          const note = item.id.endsWith('-tokens')
            ? unlimited ? 'Unlimited annual token usage included.' : 'Annual token usage cap.'
            : unlimited ? 'Annual package price for unlimited quantity.' : item.category;
          addTierLine({
            id: item.id, type: 'addon',
            label: `${plan.title} · ${tier.label || 'Tier'} · ${item.label}${unlimited ? ' (Unlimited)' : ''}`,
            note,
            qty, unitCostOriginal: origUnit, unitCostDiscounted: discUnit,
            totalOriginal: origTotal, totalDiscounted: discTotal, isDiscountable,
            sourceRef: item.id, planId: plan.id, tierId: tier.id,
          });
        });

        const tierOriginal = tierLineItems.reduce((sum, item) => sum + item.totalOriginal, 0);
        const tierDiscounted = tierLineItems.reduce((sum, item) => sum + item.totalDiscounted, 0);
        const tierTax = tierDiscounted * ((quote.taxRate || 0) / 100);
        deploymentTotals.push({
          optionId: `${plan.id}:${tier.id}`, planId: plan.id, title: plan.title, tierId: tier.id, tierLabel: tier.label || 'Tier',
          lineItems: tierLineItems, subtotalOriginal: tierOriginal,
          discountAmount: tierOriginal - tierDiscounted, subtotalDiscounted: tierDiscounted,
          taxAmount: tierTax, annualTotal: tierDiscounted + tierTax,
        });
      });
    });
  }

  // Process Custom Professional Services
  const serviceLineItems: QuoteCalculatedLineItem[] = [];
  if (quote.showServicesSection !== false && quote.customServices) {
    quote.customServices.forEach((service) => {
      if (service.cost > 0 && service.qty > 0) {
        const itemId = service.id;
        if (!excludedSet.has(itemId)) {
          const isDiscountable = service.discountable !== false;
          const discountRate = isDiscountable ? globalDiscountRate : 0;

          const origUnit = service.cost;
          const discUnit = origUnit * (1 - discountRate);
          const origTotal = origUnit * service.qty;
          const discTotal = discUnit * service.qty;

          subtotalOriginal += origTotal;
          subtotalDiscounted += discTotal;

          const serviceLine: QuoteCalculatedLineItem = {
            id: itemId,
            type: 'custom-service',
            label: `Service · ${service.description} (${service.billingType})`,
            qty: service.qty,
            unitCostOriginal: origUnit,
            unitCostDiscounted: discUnit,
            totalOriginal: origTotal,
            totalDiscounted: discTotal,
            isDiscountable,
            sourceRef: service.id,
          };
          serviceLineItems.push(serviceLine);
          lineItems.push(serviceLine);
        }
      }
    });
  }

  const serviceSubtotalOriginal = serviceLineItems.reduce((sum, item) => sum + item.totalOriginal, 0);
  const serviceSubtotalDiscounted = serviceLineItems.reduce((sum, item) => sum + item.totalDiscounted, 0);
  const serviceDiscountAmount = serviceSubtotalOriginal - serviceSubtotalDiscounted;
  const serviceTaxAmount = serviceSubtotalDiscounted * ((quote.taxRate || 0) / 100);
  const deploymentSubtotalOriginal = deploymentTotals.reduce((sum, plan) => sum + plan.subtotalOriginal, 0);
  const deploymentSubtotalDiscounted = deploymentTotals.reduce((sum, plan) => sum + plan.subtotalDiscounted, 0);
  subtotalOriginal = deploymentSubtotalOriginal + serviceSubtotalOriginal;
  subtotalDiscounted = deploymentSubtotalDiscounted + serviceSubtotalDiscounted;
  const discountAmount = subtotalOriginal - subtotalDiscounted;
  const taxAmount = deploymentTotals.reduce((sum, plan) => sum + plan.taxAmount, 0) + serviceTaxAmount;
  const grandTotal = deploymentTotals.reduce((sum, plan) => sum + plan.annualTotal, 0) + serviceSubtotalDiscounted + serviceTaxAmount;
  const effectiveDiscountRate = subtotalOriginal > 0 ? (discountAmount / subtotalOriginal) * 100 : 0;

  const commitmentYears = quote.discountSettings.commitmentYears || 1;
  const paymentScheduleStr = 'Annually';

  const annualValue = deploymentTotals.length === 1 ? deploymentTotals[0].annualTotal + serviceSubtotalDiscounted + serviceTaxAmount : grandTotal;
  const multiYearTotal = annualValue * commitmentYears;

  const annualInvoiceAmount = annualValue;
  const annualInvoiceLabel = 'One invoice per year';

  return {
    lineItems,
    subtotalOriginal,
    subtotalDiscounted,
    discountAmount,
    taxAmount,
    grandTotal,
    effectiveDiscountRate,
    annualValue,
    multiYearTotal,
    commitmentYears,
    paymentScheduleStr,
    annualInvoiceAmount,
    annualInvoiceLabel,
    deploymentTotals,
    serviceLineItems,
    serviceSubtotalOriginal,
    serviceDiscountAmount,
    serviceSubtotalDiscounted,
    serviceTaxAmount,
    serviceAnnualTotal: serviceSubtotalDiscounted + serviceTaxAmount,
  };
}

export function exportToGoogleSheetsCSV(quote: QuoteData): { csvContent: string; tsvClipboard: string } {
  const calc = calculateQuoteLineItems(quote);
  const rows: (string | number)[][] = [
    ['Quote number', quote.customerInfo.quoteNumber],
    ['Customer', quote.customerInfo.customerOrganization || quote.customerInfo.customerName],
    ['Currency', quote.customerInfo.currency || 'USD'],
    ['Billing', 'Annual'],
    [],
    ['Deployment option', 'Line item / total', 'Quantity', 'Annual amount'],
    ...calc.deploymentTotals.flatMap((option) => [
      [option.title, option.tierLabel, '', ''],
      ...option.lineItems.map((item) => [option.title, item.label, formatQuantity(item.qty, item.id.endsWith('-tokens')), item.totalDiscounted]),
      [option.title, 'Tier subtotal before discount', '', option.subtotalOriginal],
      [option.title, `Tax (${quote.taxRate || 0}%)`, '', option.taxAmount],
      [option.title, 'Annual option total incl. services', '', option.annualTotal + calc.serviceAnnualTotal],
      [],
    ]),
    ['Professional services', 'Separate from deployment', '', ''],
    ...calc.serviceLineItems.map((item) => ['Professional services', item.label, item.qty, item.totalDiscounted]),
    ['Professional services', 'Annual total incl. tax', '', calc.serviceAnnualTotal],
  ];
  const escapeCsv = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  return {
    csvContent: rows.map((row) => row.map(escapeCsv).join(',')).join('\r\n'),
    tsvClipboard: rows.map((row) => row.map((value) => String(value).replace(/[\t\r\n]/g, ' ')).join('\t')).join('\n'),
  };
}

// Keep the legacy entry point aligned with the preview generator.
export async function exportToPdf(quote: QuoteData): Promise<void> {
  const { buildPdfPreview } = await import('./pdfPreview');
  const result = buildPdfPreview(quote, 'quote', 'balanced');
  const url = URL.createObjectURL(result.blob);
  const a = document.createElement('a'); a.href = url; a.download = result.filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
