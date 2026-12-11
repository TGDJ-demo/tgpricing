import React, { useState } from 'react';
import { AddonItem, PlanColumn, TierRowData } from '../types';
import { defaultPremiumItems } from '../data/defaults';
import { formatCurrencyVal, getSelectedTierId, toQuoteCurrency, toUsd } from '../utils/exportUtils';
import { formatQuantity, parseQuantity, quantityNumber } from '../utils/quantity';
import { Tooltip } from './Tooltip';
import { Cloud, Server, Layers, Plus, Sparkles, X, ChevronDown } from 'lucide-react';

interface TierSectionProps {
  plans: PlanColumn[];
  onChangePlans: (plans: PlanColumn[]) => void;
  currencySymbol: string;
  currencyCode: string;
  activePlanId: string;
  onActivePlanChange: (planId: string) => void;
}

const inputClass = 'min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100';

function quantityAmount(quantity: number | string, unitPrice: number, unlimitedPrice = 0): number {
  return String(quantity).toLowerCase() === 'unlimited'
    ? unlimitedPrice
    : unitPrice * quantityNumber(quantity);
}

function tierSubtotal(tier: TierRowData): number {
  const licenses =
    quantityAmount(tier.deviceQty, tier.deviceCost, tier.deviceUnlimitedAnnualPrice) +
    quantityAmount(tier.customerDeviceQty ?? 0, tier.customerDeviceCost ?? 1000, tier.customerDeviceUnlimitedAnnualPrice) +
    quantityAmount(tier.browserQty, tier.browserCost, tier.browserUnlimitedAnnualPrice) +
    (tier.concurrentCost || 0) * (tier.concurrentQty || 0);
  const features = (tier.premiumItems || []).filter((item) => item.selected).reduce((sum, item) => {
    const unitPrice = item.cost * (item.customerProvidedLlm && item.id.endsWith('-ai-seats') ? 0.5 : 1);
    const packagePrice = (item.unlimitedAnnualPrice || 0) * (item.customerProvidedLlm && item.id.endsWith('-ai-seats') ? 0.5 : 1);
    return sum + quantityAmount(item.qty, unitPrice, packagePrice);
  }, 0);
  return licenses + features;
}

export const TierSection: React.FC<TierSectionProps> = ({ plans, onChangePlans, currencySymbol, currencyCode, activePlanId, onActivePlanChange }) => {
  const [expandedTierId, setExpandedTierId] = useState('');
  const [newOptionType, setNewOptionType] = useState('Custom');
  const allItems = plans.flatMap((plan) => plan.tiers.flatMap((tier) => tier.premiumItems || []));
  const allSelected = allItems.length > 0 && allItems.every((item) => item.selected);

  const updateTier = (planId: string, tierId: string, updater: (tier: TierRowData) => TierRowData) => {
    onChangePlans(plans.map((plan) => plan.id !== planId ? plan : {
      ...plan,
      tiers: plan.tiers.map((tier) => tier.id === tierId ? updater(tier) : tier),
    }));
  };

  const updatePremium = (planId: string, tierId: string, itemId: string, updater: (item: AddonItem) => AddonItem) => {
    updateTier(planId, tierId, (tier) => ({
      ...tier,
      premiumItems: (tier.premiumItems || []).map((item) => item.id === itemId ? updater(item) : item),
    }));
  };

  const updateTierField = (planId: string, tierId: string, field: keyof TierRowData, value: string | number | boolean) => {
    updateTier(planId, tierId, (tier) => ({ ...tier, [field]: value }));
  };

  const selectAllPremium = (selected: boolean) => {
    onChangePlans(plans.map((plan) => ({
      ...plan,
      tiers: plan.tiers.map((tier) => ({
        ...tier,
        premiumItems: (tier.premiumItems || []).map((item) => ({
          ...item,
          selected,
          qty: selected && (item.qty === 0 || item.qty === '') ? (item.id.endsWith('-tokens') ? 'Unlimited' : 1) : item.qty,
        })),
      })),
    })));
  };

  const addTier = (plan: PlanColumn) => {
    const tierId = `tier-${plan.id}-${Date.now()}`;
    const newTier: TierRowData = {
      id: tierId,
      prefix: plan.title.includes('On') ? 'OnPrem' : plan.title.includes('Hybrid') ? 'Hybrid' : 'Hosted',
      label: `Tier ${plan.tiers.length + 1}`,
      deviceCost: 3000,
      deviceQty: 0,
      customerDeviceCost: 1000,
      customerDeviceQty: 0,
      browserCost: 1500,
      browserQty: 0,
      premiumItems: defaultPremiumItems(tierId),
      note: '',
    };
    onChangePlans(plans.map((current) => current.id === plan.id ? { ...current, selectedTierId: tierId, tiers: [...current.tiers, newTier] } : current));
    setExpandedTierId(tierId);
  };

  const addPlan = () => {
    const planId = `plan-custom-${Date.now()}`;
    const tierId = `${planId}-tier-1`;
    const plan: PlanColumn = {
      id: planId,
      title: `${newOptionType} ${plans.filter(p => p.title.startsWith(newOptionType)).length + 1}`,
      badge: newOptionType,
      iconName: 'Server',
      selectedTierId: tierId,
      tiers: [{
        id: tierId, prefix: newOptionType, label: 'Tier 1', deviceCost: 3000, deviceQty: 0,
        customerDeviceQty: 0, customerDeviceCost: 1000, browserCost: 1500, browserQty: 0,
        premiumItems: defaultPremiumItems(tierId), note: '',
      }],
    };
    onChangePlans([...plans, plan]);
    onActivePlanChange(planId);
  };

  return (
    <section className="space-y-4" aria-labelledby="tier-pricing-heading">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="tier-pricing-heading" className="text-base font-semibold tracking-tight text-slate-950">Deployment options</h2>
          <p className="mt-1 max-w-2xl text-sm leading-5 text-slate-600">Configure annual platform licenses and premium features by tier.</p>
        </div>
      <div className="flex flex-wrap items-center gap-2">
          <select aria-label="New deployment option type" value={newOptionType} onChange={event => setNewOptionType(event.target.value)} className="cpq-input h-10 w-32">{['Hosted','On-prem','Hybrid','Custom'].map(type => <option key={type}>{type}</option>)}</select>
          <button type="button" onClick={addPlan} className="cpq-secondary-button inline-flex items-center gap-2">
            <Plus className="h-4 w-4" /> Add option
          </button>
        </div>
      </header>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div role="tablist" aria-label="Deployment options" className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
          {plans.map((plan) => <button key={plan.id} type="button" role="tab" aria-selected={plan.id === (plans.some((item) => item.id === activePlanId) ? activePlanId : plans[0]?.id)} onClick={() => onActivePlanChange(plan.id)} className={`shrink-0 rounded-md px-3.5 py-2 text-sm font-semibold transition ${plan.id === (plans.some((item) => item.id === activePlanId) ? activePlanId : plans[0]?.id) ? 'bg-white text-indigo-950 shadow-sm' : 'text-slate-600 hover:text-slate-950'}`}>{plan.title}</button>)}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={allSelected} onChange={(event) => selectAllPremium(event.target.checked)} className="h-4 w-4 accent-indigo-600" /> Select all premium features</label>
      </div>
      <div className="min-w-0">
        {plans.filter((plan) => plan.id === (plans.some((item) => item.id === activePlanId) ? activePlanId : plans[0]?.id)).map((plan) => (
          <article key={plan.id} className="min-w-0">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-lg bg-indigo-50 p-2">
                  {plan.iconName === 'Cloud' ? <Cloud className="h-4 w-4 text-indigo-700" /> : plan.iconName === 'Layers' ? <Layers className="h-4 w-4 text-indigo-700" /> : <Server className="h-4 w-4 text-indigo-700" />}
                </div>
                <div className="min-w-0">
                  <input aria-label="Deployment name" value={plan.title} onChange={(event) => onChangePlans(plans.map((item) => item.id === plan.id ? { ...item, title: event.target.value } : item))} className="w-full min-w-0 bg-transparent text-base font-semibold text-slate-950 outline-none placeholder:text-slate-400 focus:border-b focus:border-indigo-500" />
              <span className="mt-0.5 block text-xs text-slate-500">{plan.badge}</span>
                </div>
              </div>
              {plans.length > 1 && <Tooltip content="Remove this deployment option" position="left"><button type="button" aria-label={`Remove ${plan.title}`} onClick={() => { const remaining = plans.filter((item) => item.id !== plan.id); onChangePlans(remaining); if (activePlanId === plan.id && remaining[0]) onActivePlanChange(remaining[0].id); }} className="ml-2 rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700"><X className="h-4 w-4" /></button></Tooltip>}
            </div>

            <div className="space-y-3">
              {plan.tiers.map((tier) => {
                const selected = getSelectedTierId(plan) === tier.id;
                const premiumItems = tier.premiumItems || [];
                const tierTotal = tierSubtotal(tier);
                const deviceUnlimited = String(tier.deviceQty).toLowerCase() === 'unlimited';
                const customerDeviceUnlimited = String(tier.customerDeviceQty || '').toLowerCase() === 'unlimited';
                const browserUnlimited = String(tier.browserQty).toLowerCase() === 'unlimited';
                const expanded = expandedTierId ? expandedTierId === tier.id : selected;
                return (
                  <details key={tier.id} open={expanded} onToggle={(event) => { if (event.currentTarget.open) setExpandedTierId(tier.id); else if (expandedTierId === tier.id) setExpandedTierId('__closed__'); }} className={`mb-3 overflow-hidden rounded-xl border bg-white transition ${selected ? 'border-indigo-200' : 'border-slate-200'}`} aria-label={`${plan.title} ${tier.label}`}>
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                      <input type="radio" name={`tier-${plan.id}`} checked={selected} onClick={(event) => event.stopPropagation()} onChange={() => { onChangePlans(plans.map((item) => item.id === plan.id ? { ...item, selectedTierId: tier.id } : item)); setExpandedTierId(tier.id); }} aria-label={`Select ${tier.label} for ${plan.title}`} className="h-4 w-4 accent-indigo-600" />
                      <input aria-label="Tier name" value={tier.label} onClick={(event) => event.stopPropagation()} onChange={(event) => updateTierField(plan.id, tier.id, 'label', event.target.value)} className="min-w-0 flex-1 border-b border-transparent bg-transparent text-sm font-semibold text-slate-900 outline-none transition focus:border-indigo-500" />
                      <span className="ml-auto text-xs text-slate-500">{selected ? 'Included in quote' : 'Alternate tier'}</span>
                      {plan.tiers.length > 1 && <button type="button" aria-label={`Remove ${tier.label}`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onChangePlans(plans.map((item) => {
                        if (item.id !== plan.id) return item;
                        const tiers = item.tiers.filter((row) => row.id !== tier.id);
                        return { ...item, tiers, selectedTierId: item.selectedTierId === tier.id ? tiers[0]?.id : item.selectedTierId };
                      }))}} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><X className="h-4 w-4" /></button>}
                      <ChevronDown className={`h-4 w-4 text-slate-400 transition ${expanded ? 'rotate-180' : ''}`} />
                    </summary>
                    <div className="border-t border-slate-100 px-4 pb-4 pt-3">
                    <div className="space-y-2">
                      <div className="flex items-end justify-between"><p className="text-xs font-semibold text-slate-700">Platform licenses</p><span className="text-[11px] text-slate-500">Annual</span></div>
                      <div role="table" aria-label="Platform license configuration" className="overflow-hidden rounded-lg border border-slate-200">
                        <div role="row" className="hidden grid-cols-[minmax(0,1fr)_122px_92px_124px] items-center gap-2 bg-slate-50 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:grid"><span role="columnheader">License</span><span role="columnheader" className="text-right">Rate / year</span><span role="columnheader" className="text-right">Qty</span><span role="columnheader" className="text-right">Total</span></div>
                      <LicenseRow label="Device · supplied by TestGrid" rate={tier.deviceCost} quantity={tier.deviceQty} onRate={(value) => updateTierField(plan.id, tier.id, 'deviceCost', toUsd(value, currencyCode))} onQuantity={(value) => updateTierField(plan.id, tier.id, 'deviceQty', value)} currencySymbol={currencySymbol} currencyCode={currencyCode} unlimited={deviceUnlimited} packagePrice={tier.deviceUnlimitedAnnualPrice || 0} onPackagePrice={(value) => updateTierField(plan.id, tier.id, 'deviceUnlimitedAnnualPrice', value)} />
                      <LicenseRow label="Device · supplied by customer" rate={tier.customerDeviceCost ?? 1000} quantity={tier.customerDeviceQty ?? 0} onRate={(value) => updateTierField(plan.id, tier.id, 'customerDeviceCost', toUsd(value, currencyCode))} onQuantity={(value) => updateTierField(plan.id, tier.id, 'customerDeviceQty', value)} currencySymbol={currencySymbol} currencyCode={currencyCode} unlimited={customerDeviceUnlimited} packagePrice={tier.customerDeviceUnlimitedAnnualPrice || 0} onPackagePrice={(value) => updateTierField(plan.id, tier.id, 'customerDeviceUnlimitedAnnualPrice', value)} />
                      <LicenseRow label="Browser licenses" rate={tier.browserCost} quantity={tier.browserQty} onRate={(value) => updateTierField(plan.id, tier.id, 'browserCost', toUsd(value, currencyCode))} onQuantity={(value) => updateTierField(plan.id, tier.id, 'browserQty', value)} currencySymbol={currencySymbol} currencyCode={currencyCode} unlimited={browserUnlimited} packagePrice={tier.browserUnlimitedAnnualPrice || 0} onPackagePrice={(value) => updateTierField(plan.id, tier.id, 'browserUnlimitedAnnualPrice', value)} />
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-200 pt-4">
                      <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-xs font-semibold text-slate-800">Premium features</h3><span className="text-[11px] text-slate-500">{premiumItems.filter((item) => item.selected).length} selected</span></div>
                      <div role="table" aria-label="Premium feature configuration" className="overflow-hidden rounded-lg border border-slate-200">
                        <div role="row" className="hidden grid-cols-[minmax(0,1fr)_122px_92px_124px] items-center gap-2 bg-slate-50 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:grid"><span role="columnheader">Feature</span><span role="columnheader" className="text-right">Rate / year</span><span role="columnheader" className="text-right">Qty</span><span role="columnheader" className="text-right">Total</span></div>
                        {premiumItems.map((item) => {
                          const unlimited = String(item.qty).toLowerCase() === 'unlimited';
                          const displayedRate = unlimited ? (item.unlimitedAnnualPrice || 0) : item.cost;
                          const displayCategory = item.id.endsWith('-tokens') ? (unlimited ? 'Unlimited included' : 'Capped usage') : item.category;
                          return (
                            <div key={item.id} role="row" className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-slate-100 px-3 py-2 sm:grid-cols-[minmax(0,1fr)_122px_92px_124px] ${item.selected ? 'bg-white' : 'bg-white/70'}`}>
                              <div role="cell" className="grid min-w-0 grid-cols-[16px_minmax(0,1fr)] items-center gap-x-2 gap-y-1">
                                <input type="checkbox" aria-label={`Include ${item.label}`} checked={item.selected} onChange={(event) => updatePremium(plan.id, tier.id, item.id, (current) => ({ ...current, selected: event.target.checked, qty: event.target.checked && (current.qty === 0 || current.qty === '') ? (current.id.endsWith('-tokens') ? 'Unlimited' : 1) : current.qty }))} className="h-4 w-4 shrink-0 accent-indigo-600" />
                                <input aria-label="Premium feature name" value={item.label} onChange={(event) => updatePremium(plan.id, tier.id, item.id, (current) => ({ ...current, label: event.target.value }))} className="min-w-0 flex-1 truncate bg-transparent text-sm font-medium text-slate-800 outline-none focus:border-b focus:border-indigo-500" />
                                {item.selected && <span className="col-start-2 text-[11px] leading-4 text-slate-500">{displayCategory}</span>}
                              </div>
                              {item.selected ? <>
                                <label role="cell" className="flex min-w-0 items-center justify-end gap-1 text-xs text-slate-500"><span className="sm:hidden">Rate</span>{currencySymbol}<input aria-label={`${item.label} annual price`} type="number" min="0" value={displayedRate === 0 ? '' : Math.round(toQuoteCurrency(displayedRate, currencyCode))} placeholder="0" onChange={(event) => updatePremium(plan.id, tier.id, item.id, (current) => {
                                    const rate = toUsd(Number(event.target.value) || 0, currencyCode);
                                    return { ...current, [unlimited ? 'unlimitedAnnualPrice' : 'cost']: rate };
                                  })} className="w-[96px] rounded-md border border-slate-200 bg-white px-2 py-1.5 text-right text-xs font-medium text-slate-900 outline-none focus:border-indigo-400" /></label>
                                <label role="cell" className="flex items-center justify-end gap-1 text-xs text-slate-500"><span className="sm:hidden">Qty</span><input aria-label={`${item.label} quantity`} type="text" inputMode="decimal" value={formatQuantity(item.qty, item.id.endsWith('-tokens'))} placeholder={item.id.endsWith('-tokens') ? 'K / M / B' : 'Qty / ∞'} title={item.id.endsWith('-tokens') ? 'Enter a token amount such as 100K, 1.5M, or 2B. Use Unlimited for no cap.' : undefined} onChange={(event) => updatePremium(plan.id, tier.id, item.id, (current) => ({ ...current, qty: parseQuantity(event.target.value) }))} className={`${item.id.endsWith('-tokens') ? 'w-[84px]' : 'w-[84px]'} rounded-md border border-slate-200 bg-white px-2 py-1.5 text-right text-xs font-medium text-slate-900 outline-none focus:border-indigo-400`} /></label>
                                <span role="cell" className="col-span-2 text-right text-xs font-semibold text-slate-800 sm:col-span-1">{formatCurrencyVal(quantityAmount(item.qty, item.cost * (item.customerProvidedLlm && item.id.endsWith('-ai-seats') ? 0.5 : 1), (item.unlimitedAnnualPrice || 0) * (item.customerProvidedLlm && item.id.endsWith('-ai-seats') ? 0.5 : 1)), currencyCode)}</span>
                                {item.id.endsWith('-ai-seats') && <label className="col-span-2 flex cursor-pointer items-center gap-2 pl-6 text-xs font-medium text-slate-600 sm:col-span-4"><input type="checkbox" checked={Boolean(item.customerProvidedLlm)} onChange={(event) => updatePremium(plan.id, tier.id, item.id, (current) => ({ ...current, customerProvidedLlm: event.target.checked }))} className="h-3.5 w-3.5 accent-indigo-600" /> Customer provides the LLM</label>}
                              </> : <span role="cell" className="col-start-2 text-right text-xs text-slate-400 sm:col-span-3">Not included</span>}
                            </div>
                          );
                        })}
                      </div>
                      <button type="button" onClick={() => updateTier(plan.id, tier.id, (current) => ({ ...current, premiumItems: [...(current.premiumItems || []), { id: `${tier.id}-custom-${Date.now()}`, label: 'Custom premium feature', iconName: 'Puzzle', cost: 0, selected: false, category: 'Annual per unit · set rate', qty: 0, discountable: true }] }))} className="mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"><Plus className="h-3.5 w-3.5" /> Add feature</button>
                    </div>

                    <label className="mt-4 block text-sm font-semibold text-slate-700">Tier notes
                      <textarea rows={3} value={tier.note || ''} onChange={(event) => updateTierField(plan.id, tier.id, 'note', event.target.value)} placeholder="Add scope, deployment, or support notes" className={`${inputClass} mt-1.5 w-full resize-y leading-6`} />
                    </label>
                    <div className="mt-3 flex items-end justify-between gap-3 border-t border-slate-100 pt-3"><button type="button" onClick={() => addTier(plan)} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"><Plus className="h-3.5 w-3.5" /> Add tier</button><div className="text-right"><span className="block text-[11px] font-medium text-slate-500">Tier subtotal · annual · before discount</span><strong className="text-lg font-semibold tracking-tight text-slate-950">{formatCurrencyVal(tierTotal, currencyCode)}</strong></div></div>
                    </div>
                  </details>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

function LicenseRow({
  label, rate, quantity, onRate, onQuantity, currencySymbol, currencyCode,
  unlimited, packagePrice = 0, onPackagePrice,
}: {
  label: string; rate: number; quantity: number | string;
  onRate?: (value: number) => void; onQuantity: (value: number | string) => void;
  currencySymbol: string; currencyCode: string; unlimited: boolean;
  packagePrice?: number; onPackagePrice?: (value: number) => void;
}) {
  const amount = unlimited ? packagePrice : rate * (Number(quantity) || 0);
  return <div role="row" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-slate-100 px-3 py-2 sm:grid-cols-[minmax(0,1fr)_122px_92px_124px]">
    <div role="cell" className="min-w-0 text-sm font-medium text-slate-800">{label}</div>
    <label role="cell" className="flex min-w-0 items-center justify-end gap-1 text-xs text-slate-500">{currencySymbol}<input aria-label={`${label} annual unit price`} type="number" min="0" value={Math.round(toQuoteCurrency(unlimited ? packagePrice : rate, currencyCode)) || ''} placeholder="0" onChange={(event) => {
      const amountValue = toUsd(Number(event.target.value) || 0, currencyCode);
      if (unlimited) onPackagePrice?.(amountValue); else onRate?.(amountValue);
    }} className="w-[96px] rounded-md border border-slate-200 bg-white px-2 py-1.5 text-right text-xs font-medium text-slate-900 outline-none focus:border-indigo-400" /></label>
    <label role="cell" className="flex items-center justify-end gap-1 text-xs text-slate-500"><span className="sm:hidden">Qty</span><input aria-label={`${label} quantity`} type="text" value={formatQuantity(quantity)} placeholder="Qty / ∞" onChange={(event) => onQuantity(parseQuantity(event.target.value))} className="w-[84px] rounded-md border border-slate-200 bg-white px-2 py-1.5 text-right text-xs font-medium text-slate-900 outline-none focus:border-indigo-400" /></label>
    <span role="cell" className="col-span-2 text-right text-xs font-semibold text-slate-800 sm:col-span-1">{formatCurrencyVal(amount, currencyCode)}</span>
  </div>;
}
