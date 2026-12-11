import React, { useState } from 'react';
import { QuoteData, QuoteCustomerInfo, DiscountSettings, CreatorContactInfo } from '../types';
import { calculateQuoteLineItems, formatCurrencyVal, getQuotePricingIssues, toQuoteCurrency } from '../utils/exportUtils';
import { Tooltip } from './Tooltip';
import { formatQuantity } from '../utils/quantity';
import {
  Tag,
  Percent,
  PiggyBank,
  ShieldAlert,
  Calendar,
  UserCheck,
  Phone,
  Mail,
  Globe,
  HelpCircle,
  Building2,
  Download,
  X,
  CreditCard,
  FileCheck,
  Briefcase,
  Share2,
  Copy,
} from 'lucide-react';

interface LineItemsSummaryProps {
  quote: QuoteData;
  onChangeDiscount: (discount: DiscountSettings) => void;
  onChangeDisclaimer: (text: string) => void;
  onChangeCustomerInfo: (customerInfo: QuoteCustomerInfo) => void;
  onChangeCreatorInfo?: (creator: CreatorContactInfo) => void;
  onExcludeLineItem: (itemId: string) => void;
  onOpenPdfPreview: () => void;
  onOpenGoogleSheetsModal?: () => void;
  currencyCode: string;
  taxRate: number;
  discountApprovedBy: string;
  onChangeTaxRate: (rate: number) => void;
  onChangeDiscountApprovedBy: (name: string) => void;
}

export const LineItemsSummary: React.FC<LineItemsSummaryProps> = ({
  quote,
  onChangeDiscount,
  onChangeDisclaimer,
  onChangeCustomerInfo,
  onChangeCreatorInfo,
  onExcludeLineItem,
  onOpenPdfPreview,
  currencyCode,
  taxRate,
  discountApprovedBy,
  onChangeTaxRate,
  onChangeDiscountApprovedBy,
}) => {
  const calc = calculateQuoteLineItems(quote);
  const approvalMissing = quote.discountSettings.rate > 20 && discountApprovedBy.trim().toLowerCase() !== 'jeff fleishman';
  const [pullUrl, setPullUrl] = useState('');
  const [hubspotMessage, setHubspotMessage] = useState('');
  const [publishing, setPublishing] = useState(false);

  const handleRateChange = (val: number) => {
    onChangeDiscount({ ...quote.discountSettings, rate: val });
  };

  const createHubSpotPullLink = async () => {
    setPublishing(true);
    setHubspotMessage('');
    try {
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quote,
          summary: {
            quoteNumber: quote.customerInfo.quoteNumber,
            customer: {
              name: quote.customerInfo.customerName,
              organization: quote.customerInfo.customerOrganization,
              email: quote.customerInfo.customerEmail,
            },
            currency: quote.customerInfo.currency || 'USD',
            billingPeriod: 'annual',
            contractYears: calc.commitmentYears,
            discountPercent: quote.discountSettings.rate || 0,
            taxPercent: taxRate,
            taxAmount: calc.deploymentTotals.length === 1 ? toQuoteCurrency(calc.deploymentTotals[0].taxAmount + calc.serviceTaxAmount, quote.customerInfo.currency || 'USD') : null,
            annualTotal: calc.deploymentTotals.length === 1 ? toQuoteCurrency(calc.deploymentTotals[0].annualTotal + calc.serviceAnnualTotal, quote.customerInfo.currency || 'USD') : null,
            multiYearTotal: calc.deploymentTotals.length === 1 ? toQuoteCurrency((calc.deploymentTotals[0].annualTotal + calc.serviceAnnualTotal) * calc.commitmentYears, quote.customerInfo.currency || 'USD') : null,
            deploymentOptions: calc.deploymentTotals.map((option) => ({
              optionId: option.optionId,
              deploymentId: option.planId,
              deployment: option.title,
              tier: option.tierLabel,
              subtotal: toQuoteCurrency(option.subtotalDiscounted, quote.customerInfo.currency || 'USD'),
              tax: toQuoteCurrency(option.taxAmount, quote.customerInfo.currency || 'USD'),
              annualTotal: toQuoteCurrency(option.annualTotal + calc.serviceAnnualTotal, quote.customerInfo.currency || 'USD'),
              multiYearTotal: toQuoteCurrency((option.annualTotal + calc.serviceAnnualTotal) * calc.commitmentYears, quote.customerInfo.currency || 'USD'),
              lineItems: option.lineItems.map((item) => ({ id: item.id, name: item.label, quantity: item.qty, annualAmount: toQuoteCurrency(item.totalDiscounted, quote.customerInfo.currency || 'USD') })),
            })),
            professionalServices: {
              subtotal: toQuoteCurrency(calc.serviceSubtotalDiscounted, quote.customerInfo.currency || 'USD'),
              tax: toQuoteCurrency(calc.serviceTaxAmount, quote.customerInfo.currency || 'USD'),
              annualTotal: toQuoteCurrency(calc.serviceAnnualTotal, quote.customerInfo.currency || 'USD'),
              lineItems: calc.serviceLineItems.map((item) => ({ id: item.id, name: item.label, quantity: item.qty, annualAmount: toQuoteCurrency(item.totalDiscounted, quote.customerInfo.currency || 'USD') })),
            },
            lineItems: calc.lineItems.map((item) => ({
              id: item.id,
              name: item.label,
              quantity: item.qty,
              unitPrice: toQuoteCurrency(item.unitCostDiscounted, quote.customerInfo.currency || 'USD'),
              annualAmount: toQuoteCurrency(item.totalDiscounted, quote.customerInfo.currency || 'USD'),
            })),
            salesOrder: quote.salesOrder || null,
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not publish this quote.');
      setPullUrl(result.pullUrl);
      try { await navigator.clipboard.writeText(result.pullUrl); } catch { /* link stays visible for manual copy */ }
      setHubspotMessage('Pull URL created and copied. HubSpot can GET the quote and line-item summary from this URL.');
    } catch (error) {
      setHubspotMessage(error instanceof Error ? error.message : 'Could not publish this quote.');
    } finally {
      setPublishing(false);
    }
  };

  const handleCommitmentYearsChange = (years: number) => {
    onChangeDiscount({ ...quote.discountSettings, commitmentYears: years });
  };



  const creator: CreatorContactInfo = {
    authorName:
      quote.customerInfo.preparedBy ||
      quote.creatorContactInfo?.authorName ||
      'TestGrid Solutions Engineering',
    authorRole:
      quote.customerInfo.preparedByTitle ||
      quote.creatorContactInfo?.authorRole ||
      'Enterprise Advisory Lead',
    department: quote.creatorContactInfo?.department || 'Solutions Engineering & Architecture',
    authorEmail:
      quote.customerInfo.preparedByEmail ||
      quote.creatorContactInfo?.authorEmail ||
      'sales@testgrid.io',
    authorPhone: quote.creatorContactInfo?.authorPhone || '+1 (800) 555-8378',
    companyWebsite: quote.creatorContactInfo?.companyWebsite || 'https://testgrid.io',
    supportEmail: quote.creatorContactInfo?.supportEmail || 'support@testgrid.io',
  };

  const handleUpdateCreatorField = (field: keyof CreatorContactInfo, value: string) => {
    if (field === 'authorName') {
      onChangeCustomerInfo({ ...quote.customerInfo, preparedBy: value });
      return;
    }
    if (field === 'authorRole') {
      onChangeCustomerInfo({ ...quote.customerInfo, preparedByTitle: value });
      return;
    }
    if (field === 'authorEmail') {
      onChangeCustomerInfo({ ...quote.customerInfo, preparedByEmail: value });
      return;
    }
    if (onChangeCreatorInfo) {
      onChangeCreatorInfo({ ...creator, [field]: value });
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Itemized Line Items Table Box */}
      <div className="bg-white border border-violet-100 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-50 pb-3">
          <div>
            <h3 className="text-base font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-violet-600" /> Commercial Line Item Summary
            </h3>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed mt-0.5">
              Compare annual totals by deployment. Each option is priced independently.
            </p>
          </div>
          <span className="text-xs font-bold text-violet-950 bg-violet-50 border border-violet-200 px-3 py-1.5 rounded-xl shadow-2xs">
            {calc.lineItems.length} Line Item(s) Selected
          </span>
        </div>

        {calc.deploymentTotals.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Add a deployment tier to begin pricing.</div>}
        <div className="grid grid-cols-1 items-start gap-4 commercial-options">
          {calc.deploymentTotals.map((option) => {
            const optionTotal = option.annualTotal + calc.serviceAnnualTotal;
            return <section key={option.optionId} className="overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-sm">
              <header className="bg-gradient-to-r from-slate-950 to-violet-900 px-4 py-3 text-white"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-violet-200">{option.title}</p><h4 className="mt-0.5 text-base font-bold">{option.tierLabel}</h4></header>
              <div className="space-y-2 p-4">
                {option.lineItems.length ? option.lineItems.map((item) => <div key={item.id} className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2 text-sm">
                  <div className="min-w-0"><p className="font-semibold leading-5 text-slate-800">{item.label.split(' · ').slice(-1)[0]}</p><p className="mt-0.5 text-xs text-slate-500">Qty {formatQuantity(item.qty, item.id.endsWith('-tokens'))}{item.note ? ` · ${item.note}` : ''}</p></div>
                  <div className="flex shrink-0 items-center gap-2"><span className="font-semibold text-slate-900">{formatCurrencyVal(item.totalDiscounted, currencyCode)}</span><button type="button" aria-label={`Exclude ${item.label}`} onClick={() => onExcludeLineItem(item.id)} className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><X className="h-4 w-4" /></button></div>
                </div>) : <p className="py-4 text-center text-sm text-slate-400">No tier items selected</p>}
                <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs">
                  <div className="flex justify-between text-slate-600"><span>Tier subtotal</span><span>{formatCurrencyVal(option.subtotalOriginal, currencyCode)}</span></div>
                  {option.discountAmount > 0 && <div className="flex justify-between text-emerald-700"><span>Negotiated discount</span><span>−{formatCurrencyVal(option.discountAmount, currencyCode)}</span></div>}
                  <div className="flex justify-between text-slate-600"><span>Tier tax ({taxRate}%)</span><span>{formatCurrencyVal(option.taxAmount, currencyCode)}</span></div>
                  {calc.serviceAnnualTotal > 0 && <div className="flex justify-between text-slate-600"><span>Professional services</span><span>{formatCurrencyVal(calc.serviceAnnualTotal, currencyCode)}</span></div>}
                </div>
                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-violet-200 pt-3"><span className="max-w-[60%] text-xs font-bold uppercase tracking-wide text-violet-900">Annual total for this option</span><strong className="shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-slate-950">{formatCurrencyVal(optionTotal, currencyCode)}</strong></div>
                <p className="text-right text-[11px] text-slate-500">{quote.discountSettings.commitmentYears || 1}-year value · {formatCurrencyVal(optionTotal * (quote.discountSettings.commitmentYears || 1), currencyCode)}</p>
              </div>
            </section>;
          })}
        </div>
        {calc.serviceLineItems.length > 0 && <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"><h4 className="text-sm font-bold text-slate-900">Professional services · separate from deployment</h4><div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm"><span>{calc.serviceLineItems.map((item) => `${item.label} × ${item.qty}`).join(' · ')}</span><strong>{formatCurrencyVal(calc.serviceAnnualTotal, currencyCode)}</strong></div></section>}
      </div>

      <section className="cpq-panel">
        <header className="cpq-panel-header"><span className="cpq-icon-tile"><CreditCard size={19}/></span><div><h2>Pricing & contract</h2><p>Annual billing with a negotiated commitment and discount.</p></div></header>
        <div className="cpq-form-grid">
          <label className="cpq-field"><span>Negotiated discount · %</span><input aria-label="Negotiated discount percent" className="cpq-input" type="number" min="0" max="100" step="0.5" value={quote.discountSettings.rate} onChange={e=>handleRateChange(Number(e.target.value)||0)}/></label>
          <label className="cpq-field"><span>Tax rate · %</span><input aria-label="Tax rate percent" className="cpq-input" type="number" min="0" max="100" step="0.1" value={taxRate} onChange={e=>onChangeTaxRate(Number(e.target.value)||0)}/></label>
          <label className="cpq-field"><span>Contract duration</span><select className="cpq-input" value={quote.discountSettings.commitmentYears||1} onChange={e=>handleCommitmentYearsChange(Number(e.target.value))}>{[1,2,3,5].map(n=><option key={n} value={n}>{n} {n===1?'year':'years'} · billed annually</option>)}</select></label>
          {quote.discountSettings.rate>20&&<label className="cpq-field"><span>Approval · Jeff Fleishman required above 20%</span><input aria-label="Discount approver" className="cpq-input" value={discountApprovedBy} onChange={e=>onChangeDiscountApprovedBy(e.target.value)} placeholder="Jeff Fleishman"/></label>}
        </div>
      </section>
      <section className="cpq-panel">
        <header className="cpq-panel-header"><span className="cpq-icon-tile"><UserCheck size={19}/></span><div><h2>Proposal contact</h2><p>Contact information included with the proposal.</p></div></header>
        <div className="cpq-form-grid">{([['authorName','Name'],['authorRole','Job title'],['authorEmail','Email'],['department','Department'],['authorPhone','Phone'],['companyWebsite','Website'],['supportEmail','Support email']] as [keyof CreatorContactInfo,string][]).map(([key,label])=><label key={key} className="cpq-field"><span>{label}</span><input className="cpq-input" value={creator[key]||''} onChange={e=>handleUpdateCreatorField(key,e.target.value)}/></label>)}</div>
      </section>
      <section className="cpq-panel">
        <header className="cpq-panel-header"><span className="cpq-icon-tile"><ShieldAlert size={19}/></span><div><h2>Terms & delivery</h2><p>Review the commercial terms before sharing.</p></div></header>
        <label className="cpq-field"><span>Commercial terms & confidentiality notice</span><textarea className="cpq-input" rows={7} value={quote.disclaimerNotice} onChange={e=>onChangeDisclaimer(e.target.value)}/></label>
        {approvalMissing&&<p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Record Jeff Fleishman’s approval above before exporting.</p>}
        <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={onOpenPdfPreview} disabled={approvalMissing} className="cpq-primary-button disabled:opacity-50"><Download size={16}/> Preview & export quote</button><button type="button" onClick={createHubSpotPullLink} disabled={publishing||approvalMissing} className="cpq-secondary-button disabled:opacity-50"><Share2 size={16}/>{publishing?'Creating link…':'Create HubSpot pull link'}</button></div>
        {pullUrl&&<label className="cpq-field mt-4"><span>HubSpot pull URL</span><div className="flex gap-2"><input readOnly className="cpq-input" value={pullUrl}/><button aria-label="Copy API URL" className="cpq-secondary-button" onClick={()=>navigator.clipboard.writeText(pullUrl)}><Copy size={16}/></button></div></label>}
        {hubspotMessage&&<p role="status" className="mt-3 text-xs leading-5 text-slate-600">{hubspotMessage}</p>}
      </section>
    </div>
  );
};
