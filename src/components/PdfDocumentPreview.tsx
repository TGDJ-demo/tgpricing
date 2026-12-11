import type { ReactNode } from 'react';
import { QuoteData } from '../types';
import { PROPOSAL_THEMES } from '../data/themes';
import { calculateQuoteLineItems, formatCurrencyVal } from '../utils/exportUtils';
import { PdfDensity } from '../utils/pdfPreview';
import { TestGridLogo } from './TestGridLogo';
import { formatQuantity } from '../utils/quantity';

interface PdfDocumentPreviewProps {
  quote: QuoteData;
  type: 'quote' | 'order';
  density: PdfDensity;
}

export function PdfDocumentPreview({ quote, type, density }: PdfDocumentPreviewProps) {
  const calc = calculateQuoteLineItems(quote);
  const order = quote.salesOrder;
  const orderPlan = calc.deploymentTotals.find((item) => item.tierId === order?.deploymentTierId) || calc.deploymentTotals.find((item) => item.planId === order?.deploymentPlanId) || calc.deploymentTotals[0];
  const orderLineItems = [...(orderPlan?.lineItems || []), ...calc.serviceLineItems];
  const orderTax = (orderPlan?.taxAmount || 0) + calc.serviceTaxAmount;
  const orderTotal = (orderPlan?.annualTotal || 0) + calc.serviceAnnualTotal;
  const customer = quote.customerInfo;
  const theme = PROPOSAL_THEMES[quote.themePreset || 'slate-teal'];
  const compact = density === 'compact';
  const roomy = density === 'roomy';
  const providerName = customer.companyName || 'TestGrid';
  const customerName = customer.customerOrganization || customer.customerName || 'Customer';
  const terms = type === 'order' ? order?.instructions : quote.disclaimerNotice;
  const date = type === 'order' ? order?.orderDate : customer.date;
  const fieldClass = compact ? 'py-1' : roomy ? 'py-2' : 'py-1.5';

  return (
    <>
      <style>{`
          @page { size: ${type === 'quote' ? 'A4 landscape' : 'A4 portrait'}; margin: 0; }
          @media print {
          body * { visibility: hidden !important; }
          [data-preview-document], [data-preview-document] * { visibility: visible !important; }
          [data-preview-document] { box-sizing: border-box !important; position: fixed !important; left: 0 !important; top: 0 !important; width: ${type === 'quote' ? '297mm' : '210mm'} !important; min-height: ${type === 'quote' ? '210mm' : '297mm'} !important; margin: 0 !important; border: 0 !important; box-shadow: none !important; }
          [data-preview-scroll] { overflow: visible !important; height: auto !important; background: white !important; padding: 0 !important; }
        }
      `}</style>
      <div data-preview-scroll className="min-h-0 flex-1 overflow-auto bg-slate-200/80 p-4 sm:p-7">
        <article
          data-preview-document
          className={`relative mx-auto min-h-[1123px] w-full max-w-[794px] overflow-hidden border border-slate-200 bg-white px-8 py-8 shadow-xl sm:px-12 sm:py-10 print:max-w-none print:px-[10mm] print:py-[10mm] ${type === 'quote' ? 'print:min-h-[210mm] print:w-[297mm]' : 'print:min-h-[297mm] print:w-[210mm]'}`}
          style={{ color: '#0f172a' }}
        >
          {quote.watermarkSettings.enabled && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
            >
              {quote.watermarkSettings.mode === 'image' && quote.watermarkSettings.imageUrl ? (
                <img
                  src={quote.watermarkSettings.imageUrl}
                  alt=""
                  className="max-h-[45%] max-w-[78%] object-contain grayscale"
                  style={{
                    width: `${quote.watermarkSettings.imageWidth || 120}mm`,
                    opacity: Math.max(0.02, Math.min(0.3, quote.watermarkSettings.opacity || 0.08)),
                    transform: `rotate(${quote.watermarkSettings.angle ?? -20}deg)`,
                  }}
                />
              ) : (
                <div
                  className="text-center font-semibold uppercase tracking-widest"
                  style={{
                    color: quote.watermarkSettings.color || '#2c3260',
                    opacity: Math.max(0.02, Math.min(0.3, quote.watermarkSettings.opacity || 0.08)),
                    fontSize: `${Math.min(34, Math.max(16, quote.watermarkSettings.fontSize || 10))}pt`,
                    transform: `rotate(${quote.watermarkSettings.angle ?? -20}deg)`,
                  }}
                >
                  <div>{quote.watermarkSettings.text || 'TESTGRID · CONFIDENTIAL ESTIMATE'}</div>
                  {quote.watermarkSettings.subtext && <div className="mt-2 text-[0.55em]">{quote.watermarkSettings.subtext}</div>}
                </div>
              )}
            </div>
          )}

          <div className="relative z-10">
            <header
              className={`-mx-8 -mt-8 mb-6 flex items-center justify-between border-b-[3px] px-8 py-5 sm:-mx-12 sm:-mt-10 sm:px-12 ${roomy ? 'mb-9 py-7' : ''}`}
              style={{ borderColor: theme.accentColor, backgroundColor: '#f8fafc' }}
            >
              <div>
                <TestGridLogo />
                <div className="mt-1 text-[10px] font-semibold tracking-[.14em] text-slate-500">ENTERPRISE TESTING SOLUTIONS</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold tracking-[.18em]" style={{ color: theme.headerBg }}>
                  {type === 'order' ? 'SALES ORDER' : 'COMMERCIAL QUOTE'}
                </div>
                <div className="mt-1 text-sm text-slate-500">{type === 'order' ? 'Order' : 'Issue'} date · {date || '—'}</div>
              </div>
            </header>

            <h1 className="mb-5 text-2xl font-bold">{type === 'order' ? 'Sales order' : 'Commercial quote'}</h1>

            <section className={`mb-5 grid grid-cols-2 gap-4 ${roomy ? 'mb-7 gap-5' : ''}`}>
              <PreviewCard title="Customer" color={theme.headerBg}>
                <PreviewField label="Name" value={customer.customerName} className={fieldClass} />
                <PreviewField label="Organization" value={customer.customerOrganization} className={fieldClass} />
                <PreviewField label="Email" value={customer.customerEmail} className={fieldClass} />
              </PreviewCard>
              <PreviewCard title="Provider & prepared by" color={theme.headerBg}>
                <PreviewField label="Provider" value={providerName} className={fieldClass} />
                <PreviewField label="Prepared by" value={customer.preparedBy} className={fieldClass} />
                <PreviewField label="Title" value={customer.preparedByTitle} className={fieldClass} />
                <PreviewField label="Email" value={customer.preparedByEmail} className={fieldClass} />
              </PreviewCard>
            </section>

            <section
              className={`mb-5 grid grid-cols-3 gap-x-5 gap-y-3 border-y border-slate-200 py-4 text-xs ${roomy ? 'mb-7 py-5' : ''}`}
            >
              <PreviewField label={type === 'order' ? 'Sales order' : 'Quote'} value={type === 'order' ? order?.orderNumber : customer.quoteNumber} />
              <PreviewField label={type === 'order' ? 'Purchase order' : 'Validity'} value={type === 'order' ? order?.purchaseOrderNumber || 'Pending' : customer.validityDays} />
              <PreviewField label="Payment terms" value={type === 'order' ? order?.paymentTerms : customer.paymentTerms} />
              {type === 'order' && (
                <>
                  <PreviewField label="Bill to" value={order?.billingAddress || customerName} />
                  <PreviewField label="Service / ship to" value={order?.serviceAddress || 'Same as bill-to'} />
                  <PreviewField label="Source quote" value={customer.quoteNumber} />
                  <PreviewField label="Deployment tier" value={orderPlan ? `${orderPlan.title} · ${orderPlan.tierLabel}` : '—'} />
                </>
              )}
            </section>

            {type === 'quote' ? (
              <div className="mb-4 grid grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-3 print:gap-2">
                {calc.deploymentTotals.map((option) => {
                  const optionTotal = option.annualTotal + calc.serviceAnnualTotal;
                  return <section key={option.optionId} className="break-inside-avoid overflow-hidden rounded-xl border border-violet-200 bg-white">
                    <header className="bg-gradient-to-r from-slate-950 to-violet-900 px-3 py-2.5 text-white"><p className="text-xs font-bold uppercase tracking-[.1em] text-violet-200">{option.title}</p><h2 className="mt-0.5 text-base font-bold">{option.tierLabel}</h2></header>
                    <div className="space-y-2 p-3">
                      {option.lineItems.map((item) => <div key={item.id} className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2 text-[11px]"><div className="min-w-0"><p className="font-semibold leading-5 text-slate-800">{item.label.split(' · ').slice(-1)[0]}</p><p className="text-[10px] text-slate-500">Qty {formatQuantity(item.qty, item.id.endsWith('-tokens'))}</p></div><span className="shrink-0 text-right font-semibold text-slate-900">{formatCurrencyVal(item.totalDiscounted, customer.currency)}</span></div>)}
                      {option.lineItems.length === 0 && <p className="py-3 text-center text-[11px] text-slate-400">No tier items selected</p>}
                      <div className="space-y-1.5 border-t border-slate-200 pt-2 text-[11px]"><PreviewField label="Tier subtotal" value={formatCurrencyVal(option.subtotalOriginal, customer.currency)} />{option.discountAmount > 0 && <PreviewField label="Discount" value={`−${formatCurrencyVal(option.discountAmount, customer.currency)}`} />}<PreviewField label={`Tax (${quote.taxRate || 0}%)`} value={formatCurrencyVal(option.taxAmount, customer.currency)} />{calc.serviceAnnualTotal > 0 && <PreviewField label="Professional services" value={formatCurrencyVal(calc.serviceAnnualTotal, customer.currency)} />}<div className="mt-1 border-t border-violet-200 pt-1.5 font-bold"><PreviewField label="Annual option total" value={formatCurrencyVal(optionTotal, customer.currency)} /></div></div>
                    </div>
                  </section>;
                })}
              </div>
            ) : (
            <table className="mb-5 w-full border-collapse text-left text-xs">
              <thead>
                <tr style={{ backgroundColor: theme.headerBg, color: theme.headerText }}>
                  <th className="px-2.5 py-2 font-bold">DESCRIPTION</th>
                  <th className="w-[9%] px-2 py-2 text-center font-bold">QTY</th>
                  <th className="w-[19%] px-2 py-2 text-right font-bold">UNIT PRICE</th>
                  <th className="w-[20%] px-2.5 py-2 text-right font-bold">AMOUNT</th>
                </tr>
              </thead>
              <tbody>
                {orderLineItems.length ? orderLineItems.map((item, index) => (
                  <tr key={item.id} className={index % 2 ? 'bg-slate-50' : 'bg-white'}>
                    <td className="border-b border-slate-200 px-2.5 py-2.5 align-top">
                      <span className="font-semibold">{item.label}{!item.isDiscountable ? ' (Discount exempt)' : ''}</span>
                      {item.note && <span className="mt-1 block text-[9px] text-slate-500">{item.note}</span>}
                    </td>
                    <td className="border-b border-slate-200 px-2 py-2.5 text-center align-top">{formatQuantity(item.qty, item.id.endsWith('-tokens'))}</td>
                    <td className="border-b border-slate-200 px-2 py-2.5 text-right align-top">{formatCurrencyVal(item.unitCostDiscounted, customer.currency)}</td>
                    <td className="border-b border-slate-200 px-2.5 py-2.5 text-right align-top">{formatCurrencyVal(item.totalDiscounted, customer.currency)}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="border-b border-slate-200 px-2.5 py-4 text-center text-slate-500">No priced items selected</td></tr>
                )}
              </tbody>
            </table>
            )}

            {type === 'quote' && calc.serviceLineItems.length > 0 && <section className="mb-4 break-inside-avoid rounded-xl border border-slate-200 bg-slate-50/80 p-3"><h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-700">Professional services · separate line items</h2><div className="mt-2 space-y-1.5">{calc.serviceLineItems.map((item) => <div key={item.id}><PreviewField label={`${item.label} × ${item.qty}`} value={formatCurrencyVal(item.totalDiscounted, customer.currency)} /></div>)}</div><div className="mt-2 border-t border-slate-200 pt-2 text-right text-[11px] font-bold">Services annual total · {formatCurrencyVal(calc.serviceAnnualTotal, customer.currency)}</div></section>}

            {(type === 'order' || Boolean(terms?.trim())) && (
              <section className={`mb-4 rounded-lg border border-slate-200 bg-slate-50/80 p-3 ${roomy ? 'mb-6 p-5' : ''}`}>
                <h2 className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: theme.headerBg }}>
                  {type === 'order' ? 'Order instructions' : 'Commercial terms'}
                </h2>
                <p className="whitespace-pre-wrap text-[11px] leading-relaxed text-slate-700">{terms || '—'}</p>
              </section>
            )}

            {type === 'order' && <section className={`mb-5 rounded-lg border border-slate-200 bg-slate-50/90 p-3 ${roomy ? 'mb-7 p-5' : ''}`}>
              <h2 className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: theme.headerBg }}>Order summary</h2>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <PreviewField label="Deployment subtotal" value={formatCurrencyVal(orderPlan?.subtotalOriginal || 0, customer.currency)} />
                  {((orderPlan?.discountAmount || 0) + calc.serviceDiscountAmount) > 0 && <PreviewField label="Discount" value={`−${formatCurrencyVal((orderPlan?.discountAmount || 0) + calc.serviceDiscountAmount, customer.currency)}`} />}
                  {calc.serviceAnnualTotal > 0 && <PreviewField label="Professional services" value={formatCurrencyVal(calc.serviceAnnualTotal, customer.currency)} />}
                  {orderTax > 0 && <PreviewField label={`Tax (${quote.taxRate || 0}%)`} value={formatCurrencyVal(orderTax, customer.currency)} />}
                  <div className="mt-2 border-t border-slate-200 pt-2 font-bold" style={{ color: theme.headerBg }}>
                    <PreviewField label="Annual total" value={formatCurrencyVal(orderTotal, customer.currency)} />
                  </div>
                </div>
                <div className="space-y-1">
                  <PreviewField label="Billing cycle" value="Annual" />
                  <PreviewField label="Invoice schedule" value="One annual invoice" />
                  <PreviewField label="Commitment" value={`${calc.commitmentYears} year(s)`} />
                </div>
              </div>
            </section>}

            {type === 'order' && (
              <section className="grid grid-cols-2 gap-4">
                {[`For ${providerName}`, `For ${customerName}`].map((label) => (
                  <div key={label} className="rounded-lg border border-slate-200 px-3 py-3">
                    <div className="mb-8 text-[11px] font-semibold" style={{ color: theme.headerBg }}>{label}</div>
                    <div className="border-b border-slate-400" />
                    <div className="mt-2 text-[10px] text-slate-500">Authorized signature / printed name / date</div>
                  </div>
                ))}
              </section>
            )}

            <footer className="mt-8 border-t border-slate-200 pt-3 text-center text-[9px] text-slate-400">
              TestGrid · {type === 'order' ? 'Sales order' : 'Commercial quote'} · {customer.quoteNumber}
            </footer>
          </div>
        </article>
      </div>
    </>
  );
}

function PreviewCard({
  title,
  color,
  children,
}: {
  title: string;
  color: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3">
      <h2 className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color }}>{title}</h2>
      {children}
    </div>
  );
}

function PreviewField({ label, value, className = '' }: { label: string; value?: string; className?: string }) {
  return (
    <div className={`flex min-w-0 justify-between gap-3 text-[11px] ${className}`}>
      <span className="shrink-0 text-[10px] text-slate-500">{label}</span>
      <span className="min-w-0 break-words text-right font-medium text-slate-800">{value || '—'}</span>
    </div>
  );
}
