import { useEffect, useRef } from 'react';
/** Keep keyboard focus inside an open dialog and restore it to its trigger. */
export function useModalFocus(open:boolean,onClose:()=>void) {
 const ref=useRef<HTMLDivElement>(null); const close=useRef(onClose); close.current=onClose;
 useEffect(()=>{if(!open)return;const previous=document.activeElement as HTMLElement|null;const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
 const focusable=():HTMLElement[]=>Array.from<HTMLElement>(ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select,textarea,a[href],[tabindex="0"]')||[]).filter(el=>el.getClientRects().length>0);
 focusable()[0]?.focus();const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();close.current();}if(event.key==='Tab'){const items=focusable();const first=items[0],last=items.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};document.addEventListener('keydown',key);
 return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',key);previous?.focus();};},[open]);return ref;
}
