import { jsPDF, AcroFormTextField } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PROPOSAL_THEMES } from '../data/themes';
import { QuoteData } from '../types';
import { calculateQuoteLineItems, toQuoteCurrency } from './exportUtils';
import { formatQuantity } from './quantity';
import logo from '/testgrid-logo.png?inline';

export type PdfDensity = 'compact' | 'balanced' | 'roomy';
export interface PdfPreviewResult { blob: Blob; filename: string; pageCount: number; editableFieldCount: number; fitsOnePage: boolean; warnings: string[] }
export function buildPdfPreview(quote: QuoteData, type: 'quote' | 'order', density: PdfDensity): PdfPreviewResult {
  // Documents are typeset once; editing remains available in the workspace and Word export.
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: type === 'quote' ? 'landscape' : 'portrait', compress: true });
  const c = quote.customerInfo, calc = calculateQuoteLineItems(quote), order = quote.salesOrder;
  const currency = c.currency || 'USD';
  const money = (n: number) => `${currency} ${Math.round(toQuoteCurrency(n, currency)).toLocaleString('en-US')}`;
  const theme = PROPOSAL_THEMES[quote.themePreset || 'slate-teal'];
  const primary = '#17324d';
  const fs = density === 'compact' ? 9 : density === 'roomy' ? 10.5 : 9.5;
  const pad = density === 'compact' ? 1.8 : density === 'roomy' ? 2.8 : 2.2;
  const title = type === 'quote' ? 'Commercial quote' : 'Sales order';
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const L = 16, W = pageWidth - L * 2, right = pageWidth - L;
  const headerBottom = 28, contentTop = headerBottom + 6;
  const footerLineY = pageHeight - 16, bottom = footerLineY - 4;
  const maxFieldHeight = bottom - contentTop - 10;
  let y = contentTop, editableFieldCount = 0;
  const warnings: string[] = [];
  const pageHeader = () => {
    doc.setFillColor('#dbe8ed'); doc.rect(0, 0, pageWidth, headerBottom, 'F');
    ['#4c8791', '#6a9cac', '#9ac0bc'].forEach((color, i) => { doc.setFillColor(color); doc.rect(i * pageWidth / 3, 0, pageWidth / 3 + .2, 2.5, 'F'); });
    const logoWidth = 30;
    const logoSize = doc.getImageProperties(logo);
    const logoHeight = Math.min(headerBottom - 10, logoWidth * logoSize.height / logoSize.width);
    doc.addImage(logo, 'PNG', L, 4, logoHeight * logoSize.width / logoSize.height, logoHeight);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(primary);
    doc.text(title, right, 14, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor('#475569');
    doc.text((type === 'order' ? order?.orderDate || c.date : c.date) || '', right, 20, { align: 'right' });
    doc.setDrawColor(primary); doc.setLineWidth(.6); doc.line(L, headerBottom, right, headerBottom);
  };
  pageHeader();
  const ensure = (h: number) => { if (y + h > bottom) { doc.addPage(); pageHeader(); y = contentTop; } };
  const heading = (s: string) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(12); const lines = doc.splitTextToSize(s, W); ensure(28 + lines.length * 5); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(primary); doc.text(lines, L, y + 4); y += 4 + lines.length * 5; };
  const table = (head: string[], body: string[][], widths: number[], totals = false, sectionTitle = '') => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(fs);
    const rowHeight = (row: string[]) => Math.max(...row.map((value, i) => doc.splitTextToSize(value, widths[i] - pad * 2).length)) * fs * .42 + pad * 2;
    const estimatedHeight = rowHeight(head) + body.reduce((sum, row) => sum + rowHeight(row), 0) + 5;
    ensure(Math.min(estimatedHeight + (sectionTitle ? 14 : 0), bottom - contentTop));
    if (sectionTitle) heading(sectionTitle);

    autoTable(doc, { startY: y, margin: { left: L, right: L, top: contentTop, bottom: pageHeight - bottom }, head: [head], body,
      theme: 'plain', rowPageBreak: 'avoid', showHead: 'everyPage',
      styles: { font: 'helvetica', fontSize: fs, cellPadding: pad, overflow: 'linebreak', textColor: '#263449', lineColor: '#e2e8f0', lineWidth: .15, valign: 'middle' },
      headStyles: { fillColor: '#d6e8e8', textColor: primary, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: '#f4f7f8' },
      didDrawCell: (data) => { if (data.section === 'body') { doc.setDrawColor('#e4eaed'); doc.setLineWidth(.16); doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height); } },
      columnStyles: Object.fromEntries(widths.map((cellWidth, i) => [i, { cellWidth, halign: i === 0 ? 'left' : 'right' }])),
      willDrawPage: (data) => { if (data.pageNumber > 1) pageHeader(); },
      didParseCell: (data) => { if (data.section === 'head') data.cell.styles.halign = data.column.index === 0 ? 'left' : 'right'; if (totals && data.section === 'body' && (data.row.index === body.length - 1 || String((data.row.raw as string[])[0]) === 'Annual total')) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = '#e7f4f2'; } },

    });
    y = (doc as any).lastAutoTable.finalY + 5;
  };
  const paragraph = (value: string) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(fs); doc.setTextColor('#334155');
    const lines: string[] = doc.splitTextToSize(value, W);
    const step = fs * .43;
    for (const line of lines) { ensure(step + 2); doc.setFont('helvetica', 'normal'); doc.setFontSize(fs); doc.setTextColor('#334155'); doc.text(line, L, y + 3); y += step; }
    y += 3;
  };
  // Metadata uses the same typography and spacing as the document body.
  const field = (label: string, value: string, x: number, top: number, width: number, height: number) => {
    doc.setFillColor('#f5f7fb'); doc.roundedRect(x, top, width, height + 5, 2, 2, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor('#64748b'); doc.text(label.toUpperCase(), x + 4, top + 5);
    const editor = new AcroFormTextField();
    editor.fieldName = `${type}_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Math.round(top * 10)}`;
    editor.x = x + 3; editor.y = top + 7; editor.width = width - 6; editor.height = Math.max(8, height - 4);
    editor.fontName = 'helvetica'; editor.fontSize = 10; editor.color = '#17243a'; editor.multiline = true;
    editor.value = value || ''; doc.addField(editor); editableFieldCount++;
  };
  const fields = (entries: [string, string][]) => {
    for (let i = 0; i < entries.length; i += 2) {
      const pair = entries.slice(i, i + 2), width = pair.length === 2 ? (W - 4) / 2 : W;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
      const height = Math.max(10, ...pair.map(([, v]) => doc.splitTextToSize(v || ' ', width - 8).length * 4.8 + 5));
      if (height > maxFieldHeight) { for (const [label, v] of pair) { heading(label); paragraph(v); } continue; }
      ensure(height + 9); pair.forEach(([label, v], idx) => field(label, v, L + idx * (width + 4), y, width, height)); y += height + 9;
    }
  };
  fields([['Prepared for', [c.customerName, c.customerOrganization !== c.customerName ? c.customerOrganization : '', c.customerEmail].filter(Boolean).join('\n')], ['Prepared by', [c.companyName || 'TestGrid', c.preparedBy, c.preparedByTitle, c.preparedByEmail].filter(Boolean).join('\n')]]);
  paragraph(`${type === 'quote' ? 'Quote' : 'Order'}: ${type === 'quote' ? c.quoteNumber : order?.orderNumber || c.quoteNumber}  |  Payment: ${type === 'quote' ? c.paymentTerms : order?.paymentTerms || c.paymentTerms}  |  ${type === 'quote' ? 'Valid for: ' + c.validityDays : 'PO: ' + (order?.purchaseOrderNumber || 'Pending')}`);
  const options = calc.deploymentTotals;
  const selected = options.find(o => o.tierId === order?.deploymentTierId) || options.find(o => o.planId === order?.deploymentPlanId) || options[0];
  if (type === 'order') paragraph(`Contract term: ${calc.commitmentYears} year(s); billed annually.`);
  if (type === 'order') fields([['Billing address', order?.billingAddress || c.customerOrganization || c.customerName], ['Service address', order?.serviceAddress || 'Same as bill-to']]);
  if (type === 'quote') {
    ensure(92);
    heading('Compare deployment options');
    paragraph(`Choose one alternative. Prices include applicable discounts, tax and shared services. Contract term: ${calc.commitmentYears} year(s); billed annually. Options are not additive.`);
    // Three alternatives per panel; every configured tier remains visible, including zero-priced tiers.
    for (let start = 0; start < options.length; start += 3) {
      const group = options.slice(start, start + 3);
      const row = (label: string, get: (o: typeof options[number]) => number) => [label, ...group.map(o => money(get(o)))];
      const labelWidth = Math.min(64, W * .26);
      const widths = [labelWidth, ...group.map(() => (W - labelWidth) / group.length)];
      table(['Annual pricing', ...group.map((o, i) => `${start + i + 1}. ${o.title}\n${o.tierLabel}`)], [row('Deployment subtotal', o => o.subtotalOriginal), row('Discount', o => o.discountAmount + calc.serviceDiscountAmount), row('Services before discount', () => calc.serviceSubtotalOriginal), row(`Tax (${quote.taxRate || 0}%)`, o => o.taxAmount + calc.serviceTaxAmount), row('Annual total', o => o.annualTotal + calc.serviceAnnualTotal), row(`${calc.commitmentYears}-year contract total`, o => (o.annualTotal + calc.serviceAnnualTotal) * calc.commitmentYears)], widths, true);
    }
    if (!options.length) paragraph('No deployment alternatives configured.');
  }
  const detail = (o: typeof options[number], index: number) => {
    const sectionTitle = `${type === 'quote' ? `Option ${index + 1}: ` : ''}${o.title} / ${o.tierLabel}`;
    const rows = o.lineItems.map(item => [item.label.replace(`${o.title} · ${o.tierLabel}`, '').trim().replace(/^·\s*/, '').replace(/^\((.*)\)$/, '$1') + (item.note ? `\n${item.note}` : '') + (!item.isDiscountable ? '\nDiscount exempt' : ''), formatQuantity(item.qty, item.id.endsWith('-tokens')), money(item.unitCostDiscounted), money(item.totalDiscounted)]);
    table([`${type === 'quote' ? `Option ${index + 1}: ` : ''}${o.title} / ${o.tierLabel}\nDescription`, 'Qty', 'Net unit price', 'Net amount'], [...rows, ['Deployment subtotal before discount', '', '', money(o.subtotalOriginal)], ...(o.discountAmount > 0 ? [['Deployment discount', '', '', money(o.discountAmount)]] : []), ...(o.taxAmount > 0 ? [['Deployment tax', '', '', money(o.taxAmount)]] : []), ['Shared services incl. tax', '', '', money(calc.serviceAnnualTotal)], ['Annual total', '', '', money(o.annualTotal + calc.serviceAnnualTotal)]], [W * .48, W * .11, W * .2, W * .21], true, sectionTitle);
  };
  if (type === 'quote') options.forEach(detail); else if (selected) detail(selected, 0);
  if (calc.serviceLineItems.length) {
    table(['Description', 'Qty', 'Net unit price', 'Net amount'], [...calc.serviceLineItems.map(i => [i.label + (i.note ? `\n${i.note}` : ''), formatQuantity(i.qty), money(i.unitCostDiscounted), money(i.totalDiscounted)]), ...(calc.serviceTaxAmount > 0 ? [['Services tax', '', '', money(calc.serviceTaxAmount)]] : []), ['Services total (included above)', '', '', money(calc.serviceAnnualTotal)]], [W * .48, W * .11, W * .2, W * .21], true, 'Shared professional services');
  }
  const terms = type === 'order' ? order?.instructions || '' : quote.disclaimerNotice || '';
  if (terms) { heading(type === 'order' ? 'Order instructions' : 'Commercial terms'); paragraph(terms); }
  if (type === 'order') {
    // Keep both signature panels together, entirely above the reserved footer.
    const signatureHeight = 22;
    ensure(signatureHeight);
    const width = (W - 6) / 2;
    ['Provider authorization', 'Customer authorization'].forEach((label, index) => {
      const x = L + index * (width + 6);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(primary); doc.text(label, x, y + 4);
      doc.setDrawColor('#cbd5e1'); doc.setLineWidth(.25); doc.line(x, y + 15, x + width, y + 15);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor('#64748b');
      doc.text('Authorized signature / printed name / date', x + 2, y + 20);
    });
    y += signatureHeight + 6;
  }
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    if (quote.watermarkSettings.enabled) {
      try {
        const wm = quote.watermarkSettings;
        doc.saveGraphicsState(); doc.setGState(new (doc.GState as any)({ opacity: Math.min(.12, Math.max(0, wm.opacity > 1 ? wm.opacity / 100 : wm.opacity)) }));
        if (wm.mode === 'image' && wm.imageUrl) { const p = doc.getImageProperties(wm.imageUrl); const w = Math.min(140, wm.imageWidth || 100); const h = Math.min(130, w * p.height / p.width); const actualW = h * p.width / p.height; doc.addImage(wm.imageUrl, p.fileType, (pageWidth - actualW) / 2, (pageHeight - h) / 2, actualW, h); }
        else { doc.setFontSize(20); doc.setTextColor(wm.color || '#7283bd'); doc.text(wm.text || 'CONFIDENTIAL', pageWidth / 2, pageHeight / 2, { align: 'center', angle: wm.angle ?? -20 }); if (wm.subtext) { doc.setFontSize(10); doc.text(wm.subtext, pageWidth / 2 + Math.sin((wm.angle ?? -20) * Math.PI / 180) * 14, pageHeight / 2 + Math.cos((wm.angle ?? -20) * Math.PI / 180) * 14, { align: 'center', angle: wm.angle ?? -20 }); } }
        doc.restoreGraphicsState();
      } catch { doc.restoreGraphicsState(); if (!warnings.length) warnings.push('Watermark could not be rendered.'); }
    }
    doc.setDrawColor('#cbd5e1'); doc.setLineWidth(.2); doc.line(L, footerLineY, right, footerLineY); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor('#64748b'); doc.text(doc.splitTextToSize(`${c.companyName || 'TestGrid'} | ${c.quoteNumber || 'Draft'}`, W - 25).slice(0, 2), L, pageHeight - 10); doc.text(`${page} / ${pageCount}`, right, pageHeight - 10, { align: 'right' });
  }
  const filename = `${(c.customerName || 'Customer').replace(/[^a-z0-9]+/gi, '_')}_${type === 'order' ? 'Sales_Order' : 'Quote'}_${c.date || 'draft'}.pdf`;
  return { blob: doc.output('blob'), filename, pageCount, editableFieldCount, fitsOnePage: pageCount === 1, warnings };
}
