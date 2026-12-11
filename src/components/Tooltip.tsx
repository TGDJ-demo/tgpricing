import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
interface TooltipProps { content?:string; children:React.ReactNode; position?:'top'|'bottom'|'left'|'right'; className?:string }
export function Tooltip({content,children,position='top',className=''}:TooltipProps) {
 const ref=useRef<HTMLDivElement>(null); const [open,setOpen]=useState(false); const [point,setPoint]=useState({left:0,top:0});
 useLayoutEffect(()=>{if(!open||!ref.current)return;const r=ref.current.getBoundingClientRect();setPoint({left:Math.max(12,Math.min(innerWidth-252,r.left+r.width/2-120)),top:position==='bottom'||r.top<90?Math.min(innerHeight-90,r.bottom+10):Math.max(12,r.top-78)});const close=()=>setOpen(false);window.addEventListener('scroll',close,true);return()=>window.removeEventListener('scroll',close,true);},[open,position]);
 if(!content)return <>{children}</>;
 return <div ref={ref} className={`relative inline-flex min-w-0 ${className}`} onMouseEnter={()=>setOpen(true)} onMouseLeave={()=>setOpen(false)} onFocus={()=>setOpen(true)} onBlur={()=>setOpen(false)}>{children}{open&&createPortal(<div role="tooltip" className="cpq-tooltip" style={point}>{content}</div>,document.body)}</div>;
}
