import { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, WidthType, HeadingLevel } from 'docx';
import { QuoteData } from '../types';
import { calculateQuoteLineItems, toQuoteCurrency } from './exportUtils';
import { formatQuantity } from './quantity';

/** Fully editable counterpart to the PDF; monetary values are snapshots, not formulas. */
export async function exportEditableWord(quote: QuoteData, type: 'quote' | 'order') {
  const c = quote.customerInfo, calc = calculateQuoteLineItems(quote), order = quote.salesOrder;
  const currency = c.currency || 'USD';
  const money = (n: number) => `${currency} ${Math.round(toQuoteCurrency(n, currency)).toLocaleString('en-US')}`;
  const children: (Paragraph | Table)[] = [];
  const h = (text: string) => children.push(new Paragraph({ text, heading: HeadingLevel.HEADING_1 }));
  const p = (text: string) => children.push(new Paragraph({ text, spacing: { after: 100 } }));
  const table = (headers: string[], rows: string[][]) => {
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [headers, ...rows].map((row, idx) => new TableRow({ tableHeader: idx === 0, cantSplit: true, children: row.map(text => new TableCell({ shading: { fill: idx === 0 ? '29345C' : idx % 2 ? 'F3F6F9' : 'FFFFFF' }, margins: { top: 85, bottom: 85, left: 100, right: 100 }, children: text.split('\n').map(line => new Paragraph({ children: [new TextRun({ text: line, bold: idx === 0, color: idx === 0 ? 'FFFFFF' : '263449', size: 20 })] })) })) })) }));
    p('');
  };
  children.push(new Paragraph({ text: 'TestGrid | ' + (type === 'quote' ? 'Commercial quote' : 'Sales order'), heading: HeadingLevel.TITLE }));
  p(`Customer: ${c.customerName} | ${c.customerOrganization} | ${c.customerEmail}`);
  p(`Provider: ${c.companyName} | Prepared by: ${c.preparedBy} | ${c.preparedByTitle} | ${c.preparedByEmail}`);
  p(type === 'quote' ? `Quote: ${c.quoteNumber} | Date: ${c.date} | Validity: ${c.validityDays} | Payment: ${c.paymentTerms}` : `Order: ${order?.orderNumber || ''} | Date: ${order?.orderDate || c.date} | PO: ${order?.purchaseOrderNumber || ''} | Payment: ${order?.paymentTerms || c.paymentTerms}`);
  p(`Contract term: ${calc.commitmentYears} year(s); billed annually.`);
  const options = calc.deploymentTotals;
  const selected = options.find(o => o.tierId === order?.deploymentTierId) || options.find(o => o.planId === order?.deploymentPlanId) || options[0];
  if (type === 'quote') {
    h('Compare deployment options'); p('Choose one alternative. Totals include applicable discount, tax and shared services. Options are not additive.');
    for (let start = 0; start < options.length; start += 3) {
      const group = options.slice(start, start + 3);
      const r = (label: string, get: (o: typeof options[number]) => number) => [label, ...group.map(o => money(get(o)))];
      table(['Annual pricing', ...group.map((o, i) => `${start + i + 1}. ${o.title}\n${o.tierLabel}`)], [r('Deployment subtotal', o => o.subtotalOriginal), r('Discount', o => o.discountAmount + calc.serviceDiscountAmount), r('Services before discount', () => calc.serviceSubtotalOriginal), r('Tax', o => o.taxAmount + calc.serviceTaxAmount), r('Annual total', o => o.annualTotal + calc.serviceAnnualTotal), r('Contract total', o => (o.annualTotal + calc.serviceAnnualTotal) * calc.commitmentYears)]);
    }
  } else { p(`Billing address: ${order?.billingAddress || ''}`); p(`Service address: ${order?.serviceAddress || ''}`); }
  const rows = (items: typeof calc.lineItems) => items.map(i => [i.label + (i.note ? '\n' + i.note : '') + (!i.isDiscountable ? '\nDiscount exempt' : ''), formatQuantity(i.qty, i.id.endsWith('-tokens')), money(i.unitCostDiscounted), money(i.totalDiscounted)]);
  (type === 'quote' ? options : selected ? [selected] : []).forEach((o, i) => {
    h(`${type === 'quote' ? `Option ${i + 1}: ` : ''}${o.title} / ${o.tierLabel}`);
    table(['Description', 'Qty', 'Net unit price', 'Net amount'], [...rows(o.lineItems), ['Deployment subtotal before discount', '', '', money(o.subtotalOriginal)], ['Deployment discount', '', '', money(o.discountAmount)], ['Deployment tax', '', '', money(o.taxAmount)], ['Shared services incl. tax', '', '', money(calc.serviceAnnualTotal)], ['Annual total', '', '', money(o.annualTotal + calc.serviceAnnualTotal)]]);
  });
  if (calc.serviceLineItems.length) { h('Shared professional services'); table(['Description', 'Qty', 'Net unit price', 'Net amount'], [...rows(calc.serviceLineItems), ['Services tax', '', '', money(calc.serviceTaxAmount)], ['Services total (included above)', '', '', money(calc.serviceAnnualTotal)]]); }
  h(type === 'quote' ? 'Commercial terms' : 'Order instructions'); (type === 'quote' ? quote.disclaimerNotice : order?.instructions || '').split('\n').forEach(p);
  if (type === 'order') { p('Provider authorization: ______________________'); p('Customer authorization: ______________________'); }
  const blob = await Packer.toBlob(new Document({ sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 850, right: 850 } } }, children }] }));
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${(c.customerName || 'Customer').replace(/[^a-z0-9]+/gi, '_')}_${type}.docx`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
