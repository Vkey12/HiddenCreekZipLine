import {memo} from 'react'
// The valley is drawn in code so the page needs no image downloads.
type Hill=(x:number)=>number
const line=(h:Hill,dy=0,from=0,to=1000)=>{
 let d=''
 for(let x=from;x<=to;x+=20)d+=(d?'L':'M')+x+' '+(h(x)+dy).toFixed(1)
 return d
}
const fill=(h:Hill,from=0,to=1000)=>line(h,0,from,to)+'L'+to+' 1000L'+from+' 1000Z'
const far:Hill=x=>395+34*Math.sin(x/150+1)+16*Math.sin(x/61)
const ridge:Hill=x=>452+42*Math.sin(x/190+3.4)+12*Math.sin(x/70)
const left:Hill=x=>470+x*x/2300+16*Math.sin(x/95)
const right:Hill=x=>500+(1000-x)*(1000-x)/2500+14*Math.sin(x/80+1)
const nearL:Hill=x=>668+x*x/1750+10*Math.sin(x/60)
const nearR:Hill=x=>690+(1000-x)*(1000-x)/1500+10*Math.sin(x/66)
// Rows of tea bushes follow each slope and widen as they come closer.
function Tea({h,from,to,n,gap,color}:{h:Hill,from:number,to:number,n:number,gap:number,color:string}){
 return <g fill="none" stroke={color} strokeLinecap="round">{Array.from({length:n},(_,i)=>{
  const dy=gap*(i+.7)+gap*.075*i*i
  return <path key={i} d={line(x=>h(x)+dy+3*Math.sin(x/38+i*1.7),0,from,to)} strokeWidth={gap*(.5+.06*i)}/>
 })}</g>
}
const Tree=({x,y,s}:{x:number,y:number,s:number})=><g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-3 0L-2-52H2L3 0Z"/><ellipse cx="0" cy="-62" rx="38" ry="15"/><ellipse cx="-17" cy="-49" rx="24" ry="10"/><ellipse cx="20" cy="-47" rx="22" ry="9"/></g>
export default memo(function Scene(){
 return <div className="scene" aria-hidden="true">
 <svg className="land" viewBox="0 335 1000 665" preserveAspectRatio="xMidYMin slice">
  <defs>
   <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d5f0ec"/><stop offset="1" stopColor="#3d9ba3"/></linearGradient>
  </defs>
  <path fill="#a9d3c4" d={fill(far)}/>
  <path fill="#7dbba3" d={fill(ridge)}/>
  <path fill="#3f8f5c" d={fill(right,300)}/><Tea h={right} from={300} to={1000} n={11} gap={17} color="#7cb84a"/>
  <path fill="#347f52" d={fill(left)}/><Tea h={left} from={0} to={1000} n={11} gap={17} color="#93c94f"/>
  <path fill="url(#river)" d="M519 588C575 612 588 626 556 652C500 696 438 702 480 754C520 800 622 806 592 860C566 905 470 930 440 1000H760C760 930 746 890 726 850C700 790 582 770 562 735C546 704 642 692 641 646C640 614 570 604 519 588Z"/>
  <g fill="none" stroke="#effaf5" strokeWidth="4" strokeLinecap="round" opacity=".8"><path d="M560 772q30 14 58 24M640 850q22 14 36 34M560 925q40-6 74 4M500 712q16 12 24 22"/></g>
  <path fill="#1c6547" d={fill(nearR,300)}/><Tea h={nearR} from={300} to={1000} n={8} gap={23} color="#4c9a48"/>
  <path fill="#185a42" d={fill(nearL,0,800)}/><Tea h={nearL} from={0} to={800} n={8} gap={23} color="#58a548"/>
  <g fill="#0f3f35"><Tree x={70} y={690} s={1.5}/><Tree x={176} y={705} s={1}/><Tree x={905} y={712} s={1.6}/><Tree x={800} y={738} s={1}/></g>
 </svg>
 <div className="line">
  <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 5Q50 95 100 60" vectorEffect="non-scaling-stroke"/></svg>
  <Tower side="launch"/><Tower side="landing"/>
  <div className="rider"><svg viewBox="0 0 120 170"><Flying/></svg></div>
 </div></div>
})
const skin='#7d4328',dark='#12342f',cap='#ffcb3d'
// Timber platform. The cable meets the tall post at 176,10.
function Tower({side}:{side:string}){
 return <svg className={'tower '+side} viewBox="0 0 200 420">
  <g stroke="#5b3a24" strokeWidth="9" strokeLinecap="round" fill="none"><path d="M176 4V420M62 156V420M66 170L172 262M172 170L66 262M66 280L172 372M172 280L66 372"/></g>
  <path d="M176 4V150" stroke="#7a5233" strokeWidth="11" strokeLinecap="round"/>
  <g stroke="#7a5233" strokeWidth="5" strokeLinecap="round"><path d="M150 112H200M150 132H200M150 108V150"/></g>
  <path d="M30 148H200V163H30Z" fill="#a8743f"/><path d="M30 163H200V169H30Z" fill="#5b3a24"/>
  <circle cx="176" cy="10" r="8" fill={dark}/>
  {side==='landing'&&<g className="landed">
   <path d="M88 108L83 142M100 108L107 142" stroke="#1f5a78" strokeWidth="12" strokeLinecap="round"/>
   <path d="M78 146h9M103 146h10" stroke="#f7f4e8" strokeWidth="6" strokeLinecap="round"/>
   <path d="M85 74L66 50L62 28M103 74L122 50L127 28" stroke={skin} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
   <path d="M82 70Q94 64 106 70L107 108Q94 114 81 108Z" fill="#d8402a"/>
   <path d="M86 68L102 109M102 68L86 109M81 102H107" stroke={dark} strokeWidth="4"/>
   <path d="M90 58H98V69Q94 73 90 69Z" fill={skin}/><circle cx="94" cy="50" r="12" fill={skin}/>
   <path d="M89 53Q94 59 99 53" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none"/><circle cx="90" cy="48" r="1.5" fill={dark}/><circle cx="98" cy="48" r="1.5" fill={dark}/>
   <path d="M80 46A14 14 0 0 1 108 46Z" fill={cap}/><path d="M78 46H110" stroke="#e0a81c" strokeWidth="3" strokeLinecap="round"/>
  </g>}
 </svg>
}
function Flying(){
 return <>
  <g className="swing">
   <path d="M60 14V98" stroke={dark} strokeWidth="4"/>
   <path d="M60 98L52 116M60 98L74 112" stroke={dark} strokeWidth="3.5" fill="none"/>
   <path d="M50 84L68 74L62 47" stroke="#66351f" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
   <path d="M55 121L88 112L104 133" stroke="#17435c" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
   <path d="M103 137L114 131" stroke="#f7f4e8" strokeWidth="8" strokeLinecap="round"/>
   <path d="M35 80Q43 70 54 76Q63 96 64 117Q58 129 46 124Q36 104 35 80Z" fill="#d8402a"/>
   <path d="M53 121L83 122L94 146" stroke="#1f5a78" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
   <path d="M94 151L106 148" stroke="#f7f4e8" strokeWidth="9" strokeLinecap="round"/>
   <path d="M39 76Q50 96 50 125M44 115L65 111M67 114Q74 122 69 130" stroke={dark} strokeWidth="4" strokeLinecap="round" fill="none"/>
   <g transform="translate(-11 3)"><path d="M41 64L54 63L58 76Q50 82 44 77Z" fill={skin}/>
   <path d="M30 53A15 15 0 0 1 58 49L61 56L57 58Q58 69 48 70Q33 70 30 53Z" fill={skin}/>
   <circle cx="52" cy="55" r="1.7" fill={dark}/><path d="M50 63Q54 65 56 62" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none"/>
   <path d="M38 52L44 69" stroke={dark} strokeWidth="2.4" strokeLinecap="round"/>
   <path d="M27 53Q25 34 43 33Q57 33 60 47L63 50L28 56Z" fill={cap}/><path d="M28 55L62 49" stroke="#e0a81c" strokeWidth="3.5" strokeLinecap="round"/></g>
   <path d="M43 83L56 88L60 61" stroke={skin} strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
   <path d="M57 58H64M58 47H65" stroke={skin} strokeWidth="8" strokeLinecap="round"/>
  </g>
  <g className="trolley"><path d="M44 10H76V18H44Z" fill={dark}/><circle cx="50" cy="8" r="7" fill="#f7f4e8" stroke={dark} strokeWidth="4"/><circle cx="70" cy="8" r="7" fill="#f7f4e8" stroke={dark} strokeWidth="4"/></g>
 </>
}
// The same tea rows, used as an edge for the pass and the footer.
export const TeaRows=()=><svg className="tearows" viewBox="0 0 600 60" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path fill="#185a42" d={line(x=>14+9*Math.sin(x/70),0,0,600)+'L600 60L0 60Z'}/><g fill="none" stroke="#58a548" strokeLinecap="round">{[0,1,2].map(i=><path key={i} d={line(x=>22+i*14+(9-i)*Math.sin(x/70)+1.5*Math.sin(x/30+i),0,0,600)} strokeWidth={5+i*1.5}/>)}</g></svg>
