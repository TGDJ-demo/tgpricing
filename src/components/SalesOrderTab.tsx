import React, { useState } from 'react';
import { FileText, ShieldCheck, Share2, Copy, RefreshCw } from 'lucide-react';
import { QuoteData, SalesOrderData } from '../types';
import { calculateQuoteLineItems, formatCurrencyVal } from '../utils/exportUtils';
import { TestGridLogo } from './TestGridLogo';
import { formatQuantity } from '../utils/quantity';

interface SalesOrderTabProps {
  quote: QuoteData;
  order: SalesOrderData;
  onChangeOrder: (order: SalesOrderData) => void;
  onOpenPdfPreview: () => void;
  onPublishHubSpot: () => Promise<string>;
}

export const SalesOrderTab: React.FC<SalesOrderTabProps> = ({ quote, order, onChangeOrder, onOpenPdfPreview, onPublishHubSpot }) => {
  const [hubspotUrl, setHubspotUrl] = useState('');
  const [hubspotState, setHubspotState] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [hubspotRecordId, setHubspotRecordId] = useState('');
  const [hubspotObjectType, setHubspotObjectType] = useState('deals');
  const calc = calculateQuoteLineItems(quote);
  const approvalMissing = quote.discountSettings.rate > 20 && quote.discountApprovedBy?.trim().toLowerCase() !== 'jeff fleishman';
  const currency = quote.customerInfo.currency || 'USD';
  const customer = quote.customerInfo;
  const selectedPlan = calc.deploymentTotals.find((item) => item.tierId === order.deploymentTierId) || calc.deploymentTotals.find((item) => item.planId === order.deploymentPlanId) || calc.deploymentTotals[0];
  const orderLineItems = [...(selectedPlan?.lineItems || []), ...calc.serviceLineItems];
  const orderTax = (selectedPlan?.taxAmount || 0) + calc.serviceTaxAmount;
  const orderTotal = (selectedPlan?.annualTotal || 0) + calc.serviceAnnualTotal;

  const updateOrder = <K extends keyof SalesOrderData>(key: K, value: SalesOrderData[K]) => {
    onChangeOrder({ ...order, [key]: value });
  };

  const inputClass =
    'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:bg-white focus:border-violet-300 focus:bg-white focus:ring-2 focus:ring-violet-400/30';
  const labelClass = 'mb-2 block text-xs font-semibold text-slate-600';

  return (
    <section className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-indigo-950/5">
      <div className="relative z-10">
      <header className="cpq-surface-header p-6 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <TestGridLogo />
            <div className="mt-1 text-xs uppercase tracking-widest text-slate-500">
              Enterprise testing solutions
            </div>
          </div>
          <div className="cpq-order-heading text-right">
            <div className="text-[11px] font-semibold uppercase tracking-[.2em] text-violet-700">
              Quote conversion
            </div>
            <h1 className="mt-1 text-3xl font-semibold text-slate-900">Sales Order</h1>
            <div className="mt-1 text-sm text-slate-600">Source quote · {customer.quoteNumber}</div>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <ShieldCheck className="h-4 w-4 text-teal-600" />
          Prepared for {customer.customerName || 'Your customer'}
          <span className="ml-auto">{order.orderDate}</span>
        </div>
      </header>

      <div className="space-y-8 p-5 sm:p-9">
        <div className="grid gap-5 sm:grid-cols-3">
          <Info
            label="Customer"
            primary={customer.customerName}
            lines={[customer.customerOrganization, customer.customerEmail]}
          />
          <Info
            label="Prepared by"
            primary={customer.preparedBy}
            lines={[customer.preparedByTitle, customer.preparedByEmail]}
          />
          <Info
            label="Provider"
            primary={customer.companyName}
            lines={[
              `${calc.commitmentYears} year commitment`,
              'Annual billing',
            ]}
          />
        </div>

        <section className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 cpq-order-fields">
          <label className="block min-w-0"><span className={labelClass}>Deployment tier for this order</span><select value={selectedPlan?.optionId || ''} onChange={(event) => {
            const option = calc.deploymentTotals.find((item) => item.optionId === event.target.value);
            if (option) onChangeOrder({ ...order, deploymentPlanId: option.planId, deploymentTierId: option.tierId });
          }} className={inputClass}>{calc.deploymentTotals.map((option) => <option key={option.optionId} value={option.optionId}>{option.title} · {option.tierLabel}</option>)}</select></label>
          <div className="flex items-end gap-2"><div className="min-w-0 flex-1"><OrderInput label="Sales order number" value={order.orderNumber} onChange={(v) => updateOrder('orderNumber', v)} className={inputClass} labelClass={labelClass} /></div><button type="button" title="Generate a new sales order number" aria-label="Generate a new sales order number" className="cpq-secondary-button h-10" onClick={() => updateOrder('orderNumber', `TG-SO-${new Date().getFullYear()}-${Math.floor(1000+Math.random()*9000)}`)}><RefreshCw size={16}/></button></div>
          <OrderInput label="Order date" type="date" value={order.orderDate} onChange={(v) => updateOrder('orderDate', v)} className={inputClass} labelClass={labelClass} />
          <OrderInput label="Purchase order number" value={order.purchaseOrderNumber || 'Pending'} onChange={(v) => updateOrder('purchaseOrderNumber', v)} placeholder="Pending" className={inputClass} labelClass={labelClass} />
          <OrderInput label="Payment terms" value={order.paymentTerms} onChange={(v) => updateOrder('paymentTerms', v)} placeholder="e.g. Net 30" className={inputClass} labelClass={labelClass} />
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <OrderAddress label="Bill to" address={order.billingAddress} placeholder={`${customer.customerOrganization || customer.customerName}\n${customer.customerEmail}`} onChange={(v) => updateOrder('billingAddress', v)} className={inputClass} labelClass={labelClass} />
          <OrderAddress label="Service / ship to" address={order.serviceAddress} placeholder="Same as bill-to" onChange={(v) => updateOrder('serviceAddress', v)} className={inputClass} labelClass={labelClass} />
        </div>

        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[.2em] text-slate-500">Order details</div>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">Products & services</h2>
            </div>
            <span className="text-xs text-slate-500">{orderLineItems.length} items · {selectedPlan?.title || 'No deployment selected'}</span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="cpq-order-table w-full table-fixed text-left text-[12px]">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-[46%] px-5 py-3">Description</th>
                  <th className="w-[12%] px-4 py-3 text-center">Qty</th>
                  <th className="w-[20%] px-4 py-3 text-right">Unit price</th>
                  <th className="w-[22%] px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orderLineItems.length ? orderLineItems.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3.5 font-medium text-slate-800">
                      {item.label}
                      {item.note && <div className="mt-1 text-xs font-normal text-slate-500">{item.note}</div>}
                    </td>
                    <td data-label="Quantity" className="px-3 py-3.5 text-center text-slate-600">{formatQuantity(item.qty, item.id.endsWith('-tokens'))}</td>
                    <td data-label="Unit price" className="px-3 py-3.5 text-right text-slate-600">{formatCurrencyVal(item.unitCostDiscounted, currency)}</td>
                    <td data-label="Amount" className="px-3 py-3.5 text-right font-medium text-slate-900">{formatCurrencyVal(item.totalDiscounted, currency)}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-500">No priced items selected</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid items-start gap-5 cpq-order-summary">
          <label className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className={labelClass}>Order instructions</span>
            <span className="mt-1 block text-xs text-slate-500">Delivery, provisioning, or procurement instructions.</span>
            <textarea
              value={order.instructions}
              onChange={(event) => updateOrder('instructions', event.target.value)}
              placeholder="Add order-specific instructions"
              rows={4}
              className={`${inputClass} mt-3 resize-y leading-6`}
            />
          </label>
          <div className="rounded-2xl border border-indigo-100 cpq-surface-header p-5 text-indigo-950 shadow-sm">
            <div className="text-xs uppercase tracking-widest text-indigo-500">Order summary</div>
            <div className="mt-4 flex justify-between text-sm text-slate-600">
              <span>Deployment subtotal</span><span>{formatCurrencyVal(selectedPlan?.subtotalOriginal || 0, currency)}</span>
            </div>
            {((selectedPlan?.discountAmount || 0) + calc.serviceDiscountAmount) > 0 && (
              <div className="mt-2 flex justify-between text-sm text-slate-600">
                <span>Discount</span><span>−{formatCurrencyVal((selectedPlan?.discountAmount || 0) + calc.serviceDiscountAmount, currency)}</span>
              </div>
            )}
            {calc.serviceAnnualTotal > 0 && <div className="mt-2 flex justify-between text-sm text-slate-600"><span>Professional services</span><span>{formatCurrencyVal(calc.serviceAnnualTotal, currency)}</span></div>}
            {orderTax > 0 && <div className="mt-2 flex justify-between text-sm text-slate-600"><span>Tax ({quote.taxRate || 0}%)</span><span>{formatCurrencyVal(orderTax, currency)}</span></div>}
            <div className="my-4 border-t border-indigo-100" />
            <div className="flex flex-wrap items-end justify-between gap-3">
              <span className="text-sm font-medium">Total annual</span>
              <span className="text-xl font-semibold text-indigo-800">{formatCurrencyVal(orderTotal, currency)}</span>
            </div>
            <div className="mt-3 text-xs text-slate-500">{calc.paymentScheduleStr} · {currency}</div>
          </div>
        </div>

        <section className="border-t border-slate-200 pt-6">
          <h2 className="text-lg font-semibold text-slate-900">Acceptance & signatures</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">By signing below, each party confirms acceptance of this order and its commercial terms.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <SignatureBlock title={`For ${customer.companyName || 'TestGrid'}`} name={customer.preparedBy} />
            <SignatureBlock title={`For ${customer.customerOrganization || customer.customerName || 'Customer'}`} name={customer.customerName} />
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-indigo-100 pt-5">
          <div className="text-xs text-slate-500">A4 portrait · sales order PDF</div>
          {approvalMissing && <p role="alert" className="w-full text-xs text-amber-800">Enter Jeff Fleishman in the approval field on the quote tab before exporting.</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={approvalMissing} onClick={onOpenPdfPreview} className="cpq-primary-button inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"><FileText className="h-4 w-4" /> Preview &amp; download order PDF</button>
            <button type="button" disabled={approvalMissing || publishing} onClick={async () => { setPublishing(true); setHubspotState(''); try { const url = await onPublishHubSpot(); setHubspotUrl(url); setHubspotState('Pull URL created and copied.'); try { await navigator.clipboard.writeText(url); } catch { /* URL remains available below */ } } catch (error) { setHubspotState(error instanceof Error ? error.message : 'Could not publish this order.'); } finally { setPublishing(false); } }} className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-5 py-3 text-sm font-semibold text-indigo-900 shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"><Share2 className="h-4 w-4" /> {publishing ? 'Sending…' : 'Create pull link'}</button>
          </div>
          <div className="flex w-full flex-wrap items-end gap-2"><label className="min-w-[180px] flex-1 text-xs font-semibold text-slate-600">HubSpot record ID<input className={inputClass} value={hubspotRecordId} onChange={event => setHubspotRecordId(event.target.value)} placeholder="Deal or contact ID" inputMode="numeric" /></label><label className="text-xs font-semibold text-slate-600">Record type<select className={inputClass} value={hubspotObjectType} onChange={event => setHubspotObjectType(event.target.value)}><option value="deals">Deal</option><option value="contacts">Contact</option><option value="companies">Company</option><option value="tickets">Ticket</option></select></label><button type="button" className="cpq-primary-button" disabled={!hubspotRecordId || publishing || approvalMissing} onClick={async () => { setPublishing(true); setHubspotState(''); try { const { buildPdfPreview } = await import('../utils/pdfPreview'); const result = buildPdfPreview(quote, 'order', 'balanced'); const bytes = new Uint8Array(await result.blob.arrayBuffer()); let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte); const response = await fetch('/api/hubspot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recordId: hubspotRecordId, objectType: hubspotObjectType, filename: result.filename, pdfBase64: btoa(binary) }) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error || 'HubSpot upload failed.'); setHubspotState(`PDF attached to ${hubspotObjectType} record ${hubspotRecordId}.`); } catch (error) { setHubspotState(error instanceof Error ? error.message : 'HubSpot upload failed.'); } finally { setPublishing(false); } }}>Attach PDF to HubSpot record</button></div>
          {hubspotState && <div className="w-full rounded-xl bg-slate-50 p-3 text-sm text-slate-700" role="status">{hubspotState}{hubspotUrl && <div className="mt-2 flex flex-wrap items-center gap-2 break-all text-xs"><a href={hubspotUrl} target="_blank" rel="noreferrer" className="text-indigo-700 underline">{hubspotUrl}</a><button type="button" onClick={() => navigator.clipboard.writeText(hubspotUrl)} className="inline-flex items-center gap-1 rounded border px-2 py-1"><Copy className="h-3 w-3" /> Copy</button></div>}</div>}
        </div>
      </div>
      </div>
    </section>
  );
};

const Info: React.FC<{ label: string; primary?: string; lines: (string | undefined)[] }> = ({ label, primary, lines }) => (
  <div className="min-w-0 border-l-2 border-teal-400 pl-4">
    <div className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-500">{label}</div>
    <div className="mt-2 break-words text-sm font-semibold text-slate-900">{primary || '—'}</div>
    {lines.filter(Boolean).map((line, index) => <div key={index} className="mt-1 break-words text-xs text-slate-500">{line}</div>)}
  </div>
);

const OrderInput: React.FC<{
  label: string;
  value: string;
  type?: string;
  placeholder?: string;
  className: string;
  labelClass: string;
  onChange: (value: string) => void;
}> = ({ label, value, type = 'text', placeholder, className, labelClass, onChange }) => (
  <label className="block min-w-0">
    <span className={labelClass}>{label}</span>
    <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={className} />
  </label>
);

const OrderAddress: React.FC<{
  label: string;
  address: string;
  placeholder: string;
  className: string;
  labelClass: string;
  onChange: (value: string) => void;
}> = ({ label, address, placeholder, className, labelClass, onChange }) => (
  <label className="block min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 shadow-sm focus-within:border-violet-300 focus-within:ring-2 focus-within:ring-violet-400/30">
    <span className={labelClass}>{label}</span>
    <textarea value={address} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={3} className={`${className} mt-3 resize-y leading-5`} />
  </label>
);

const SignatureBlock: React.FC<{ title: string; name?: string }> = ({ title, name }) => (
  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
    <div className="text-xs font-semibold text-slate-800">{title}</div>
    <div className="mt-10 border-b border-slate-400" />
    <div className="mt-2 text-[10px] text-slate-500">Authorized signature{name ? ` · ${name}` : ''}</div>
    <div className="mt-5 border-b border-slate-300 pb-1 text-[10px] text-slate-500">Name, title & date</div>
  </div>
);
