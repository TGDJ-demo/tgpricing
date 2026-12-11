import { QuoteCustomerInfo } from '../types';
import { Building2, UserRound, CalendarDays, RefreshCw } from 'lucide-react';

interface CustomerHeaderProps { customerInfo: QuoteCustomerInfo; onChangeCustomerInfo: (updated: QuoteCustomerInfo) => void }
export function CustomerHeader({ customerInfo: c, onChangeCustomerInfo }: CustomerHeaderProps) {
  const groups = [
    { title: 'Customer & organization', description: 'The recipient of this proposal.', icon: Building2, fields: [['customerName', 'Customer name'], ['customerOrganization', 'Organization'], ['customerEmail', 'Email address']] },
    { title: 'Account team', description: 'Your point of contact for this engagement.', icon: UserRound, fields: [['companyName', 'Provider entity'], ['preparedBy', 'Account lead'], ['preparedByTitle', 'Job title'], ['preparedByEmail', 'Account lead email']] },
    { title: 'Proposal details', description: 'Reference, dates and payment expectations.', icon: CalendarDays, fields: [['quoteNumber', 'Quote reference'], ['date', 'Issue date'], ['validityDays', 'Validity'], ['paymentTerms', 'Payment terms']] },
  ];
  return <div className="cpq-section-stack">{groups.map(({title,description,icon:Icon,fields}) => <section key={title} className="cpq-panel">
    <header className="cpq-panel-header"><span className="cpq-icon-tile"><Icon size={19}/></span><div><h2>{title}</h2><p>{description}</p></div></header>
    <div className="cpq-form-grid">{fields.map(([key,label]) => <label key={key} className="cpq-field" title={`${label}: ${title === 'Proposal details' ? 'Used on the generated quote and sales order.' : title === 'Account team' ? 'Identifies the TestGrid contact on the document.' : 'Identifies the customer receiving the proposal.'}`}><span>{label}</span><div className="flex min-w-0 gap-2"><input aria-label={label} type={key==='date'?'date':key.toLowerCase().includes('email')?'email':'text'} value={String(c[key as keyof QuoteCustomerInfo] || '')} onChange={e=>onChangeCustomerInfo({...c,[key]:e.target.value})} className="cpq-input"/>{key==='quoteNumber' && <button type="button" className="cpq-secondary-button shrink-0" aria-label="Generate quote reference" onClick={()=>onChangeCustomerInfo({...c,quoteNumber:`TG-${new Date().getFullYear()}-${Math.floor(1000+Math.random()*9000)}`})}><RefreshCw size={16}/></button>}</div></label>)}</div>
  </section>)}</div>;
}
