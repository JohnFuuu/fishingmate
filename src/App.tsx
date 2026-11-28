import { FormEvent, ReactNode, useMemo, useState } from 'react';

type Page =
  | 'discover'
  | 'spot'
  | 'createSpot'
  | 'activities'
  | 'activity'
  | 'createActivity'
  | 'messages'
  | 'friends'
  | 'profile'
  | 'notifications';

type Spot = {
  id: number;
  name: string;
  area: string;
  fish: string[];
  distance: string;
  private?: boolean;
  note?: string;
};

type Activity = {
  id: number;
  title: string;
  area: string;
  date: string;
  time: string;
  members: number;
  max: number;
  host: string;
  spot: string;
  joined?: boolean;
  privateSpot?: boolean;
};

const initialSpots: Spot[] = [
  { id: 1, name: 'Murrays Bay Wharf', area: 'North Shore', fish: ['Snapper', 'Kahawai'], distance: '4.2 km', note: 'Easy wharf access' },
  { id: 2, name: 'Musick Point', area: 'Bucklands Beach', fish: ['Kahawai', 'Trevally'], distance: '12 km', note: 'Best on incoming tide' },
  { id: 3, name: 'Secret East Coast Ledge', area: 'East Auckland', fish: ['Snapper'], distance: '18 km', private: true, note: 'Private spot' },
];

const initialActivities: Activity[] = [
  { id: 1, title: 'Sunrise snapper session', area: 'North Shore', date: 'SAT, 25 MAY', time: '5:30 AM', members: 3, max: 5, host: 'Mia Chen', spot: 'Murrays Bay Wharf' },
  { id: 2, title: 'Easy Sunday fish', area: 'East Auckland', date: 'SUN, 26 MAY', time: '7:00 AM', members: 2, max: 4, host: 'Noah Williams', spot: 'Private coastal spot', privateSpot: true },
  { id: 3, title: 'After-work harbour cast', area: 'Waitematā Harbour', date: 'THU, 30 MAY', time: '5:45 PM', members: 5, max: 6, host: 'Leo Martin', spot: 'Westhaven Marina' },
];

const iconPaths: Record<string, ReactNode> = {
  compass: <><circle cx="12" cy="12" r="8"/><path d="m15 9-2 4-4 2 2-4 4-2Z"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r=".5"/><circle cx="3.5" cy="12" r=".5"/><circle cx="3.5" cy="18" r=".5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  arrow: <path d="m15 18-6-6 6-6"/>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.51-1H3v-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6V3h4v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.63.55.97 1.51 1H21v4h-.09c-.96.03-1.37.37-1.51 1Z"/></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  send: <><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  alert: <><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.6 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z"/></>,
  wave: <><path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 13c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 18c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/></>,
};

function Icon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{iconPaths[name]}</svg>;
}

function Avatar({ name, size = 'md', status = false }: { name: string; size?: 'sm' | 'md' | 'lg'; status?: boolean }) {
  const colors: Record<string, string> = { M: '#d97a58', N: '#237d7a', L: '#6e80a6', A: '#c7954e', S: '#967086', J: '#477b73' };
  const px = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-16 h-16 text-xl' : 'w-10 h-10 text-sm';
  return <div className="relative shrink-0"><div className={`${px} rounded-full text-white grid place-items-center font-bold ring-2 ring-white`} style={{ background: colors[name[0]] || '#315a70' }}>{name.split(' ').map(x => x[0]).slice(0,2).join('')}</div>{status && <i className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[#5bad83] ring-2 ring-white" />}</div>;
}

function FishTag({ children }: { children: ReactNode }) {
  return <span className="fish-tag">{children}</span>;
}

function Toast({ message }: { message: string }) {
  return <div className="toast"><span className="grid h-6 w-6 place-items-center rounded-full bg-[#dff4ed] text-[#157566]"><Icon name="check" size={15}/></span>{message}</div>;
}

function MapCanvas({ selected, setSelected, compact = false }: { selected?: number | null; setSelected?: (id: number) => void; compact?: boolean }) {
  return <div className={`map-canvas ${compact ? 'h-52' : 'h-[390px] lg:h-[calc(100vh-188px)]'}`}>
    <div className="map-water" />
    <span className="map-label top-[19%] left-[16%]">Rangitoto</span>
    <span className="map-label top-[57%] left-[49%]">Waitematā Harbour</span>
    <span className="map-label top-[72%] left-[18%]">Auckland</span>
    <div className="map-road top-[54%] left-[8%] w-[52%] rotate-[-12deg]" />
    {[{id:1,x:'25%',y:'27%'},{id:2,x:'73%',y:'60%'},{id:3,x:'48%',y:'36%'}].map(p =>
      <button aria-label="Open fishing spot" onClick={() => setSelected?.(p.id)} key={p.id} className={`map-pin ${selected === p.id ? 'active' : ''}`} style={{ left:p.x, top:p.y }}><Icon name={p.id === 3 ? 'lock' : 'pin'} size={p.id === 3 ? 17 : 20}/></button>
    )}
    {!compact && <button className="locate-btn" aria-label="Locate me"><span className="h-3 w-3 rounded-full border-[3px] border-[#147b78]"/></button>}
  </div>;
}

function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: string; back?: () => void; action?: ReactNode }) {
  return <header className="page-header">
    <div className="flex min-w-0 items-center gap-3">{back && <button onClick={back} className="icon-btn"><Icon name="arrow"/></button>}<div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div></div>
    {action}
  </header>;
}

function PrimaryButton({ children, onClick, className = '', type = 'button', disabled = false }: { children: ReactNode; onClick?: () => void; className?: string; type?: 'button'|'submit'; disabled?: boolean }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`primary-btn ${className}`}>{children}</button>;
}

function ActivityCard({ activity, open, toggleJoin }: { activity: Activity; open: () => void; toggleJoin: () => void }) {
  const left = activity.max - activity.members;
  return <article className="activity-card">
    <div onClick={open} className="cursor-pointer">
      <div className="flex items-start justify-between gap-3">
        <span className="date-pill">{activity.date}</span>
        <span className={`capacity ${left === 1 ? 'urgent' : ''}`}>{left === 0 ? 'Full' : `${left} spot${left === 1 ? '' : 's'} left`}</span>
      </div>
      <h3>{activity.title}</h3>
      <div className="meta-row"><Icon name="calendar" size={16}/>{activity.time}<span>·</span>{activity.area}</div>
      {activity.privateSpot && <div className="private-note"><Icon name="lock" size={14}/>Exact location visible after joining</div>}
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center"><div className="flex -space-x-2"><Avatar name={activity.host} size="sm"/><Avatar name="Ava Scott" size="sm"/><Avatar name="Jack Lee" size="sm"/></div><span className="ml-2 text-xs text-[#6b7a80]">{activity.members}/{activity.max} going</span></div>
        <Icon name="chevron" className="text-[#8a999d]" size={18}/>
      </div>
    </div>
    <button disabled={!activity.joined && left === 0} onClick={toggleJoin} className={`join-btn ${activity.joined ? 'joined' : ''}`}>{activity.joined ? 'Going ✓' : left === 0 ? 'Full' : 'Join'}</button>
  </article>;
}

function Discover({ spots, go, toast }: { spots: Spot[]; go: (p: Page) => void; toast: (s:string)=>void }) {
  const [view, setView] = useState<'map'|'list'>('map');
  const [query, setQuery] = useState('');
  const [fish, setFish] = useState('All');
  const [selected, setSelected] = useState<number|null>(null);
  const results = spots.filter(s => (fish === 'All' || s.fish.includes(fish)) && `${s.name} ${s.area}`.toLowerCase().includes(query.toLowerCase()));
  const selectedSpot = spots.find(s => s.id === selected);
  return <div>
    <PageHeader title="Find your next cast" subtitle="Auckland, New Zealand" action={<button onClick={() => go('notifications')} className="icon-btn relative"><Icon name="bell"/><i className="notification-dot"/></button>}/>
    <div className="px-4 lg:px-8">
      <div className="search-row"><label className="search-box"><Icon name="search" size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search spots or areas"/></label><div className="segmented"><button className={view==='map'?'active':''} onClick={()=>setView('map')}><Icon name="map" size={17}/><span>Map</span></button><button className={view==='list'?'active':''} onClick={()=>setView('list')}><Icon name="list" size={17}/><span>List</span></button></div></div>
      <div className="filter-scroll">{['All','Snapper','Kahawai','Trevally','Kingfish'].map(x=><button key={x} onClick={()=>setFish(x)} className={fish===x?'active':''}>{x}</button>)}</div>
      {view === 'map' ? <div className="relative mt-4 overflow-hidden rounded-[24px] border border-white shadow-sm"><MapCanvas selected={selected} setSelected={setSelected}/>{selectedSpot && <div className="spot-preview">
        <div className="flex justify-between gap-3"><div><div className="flex items-center gap-2"><h3>{selectedSpot.name}</h3>{selectedSpot.private && <Icon name="lock" size={14} className="text-[#65767b]"/>}</div><p>{selectedSpot.area} · {selectedSpot.distance}</p></div><button onClick={()=>setSelected(null)}><Icon name="close" size={18}/></button></div>
        <div className="mt-3 flex gap-2">{selectedSpot.fish.map(f=><FishTag key={f}>{f}</FishTag>)}</div>
        <PrimaryButton onClick={()=>go('spot')} className="mt-4 w-full">View spot details <Icon name="chevron" size={17}/></PrimaryButton>
      </div>}</div> :
      <div className="spot-grid">{results.length ? results.map(s=><button key={s.id} onClick={()=>go('spot')} className="spot-card text-left">
        <div className="spot-thumb"><div className="mini-coast"/><span><Icon name={s.private?'lock':'pin'} size={18}/></span></div>
        <div className="p-4"><div className="flex justify-between"><h3>{s.name}</h3><Icon name="chevron" size={17}/></div><p>{s.area} · {s.distance}</p><div className="mt-3 flex flex-wrap gap-2">{s.fish.map(f=><FishTag key={f}>{f}</FishTag>)}</div></div>
      </button>) : <EmptyState title="No spots found" text="Try a different fish species or search area."/>}</div>}
      <button onClick={()=>go('createSpot')} className="floating-action"><Icon name="plus" size={20}/> Add spot</button>
      {view==='map' && <button onClick={()=>{toast('Showing 3 public activities nearby');go('activities')}} className="nearby-banner"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#daf2ed] text-[#12746f]"><Icon name="users" size={18}/></span><span><strong>3 public activities nearby</strong><small>See who’s heading out</small></span><Icon name="chevron" size={18}/></button>}
    </div>
  </div>;
}

function SpotDetails({ go }: { go: (p:Page)=>void }) {
  return <div><PageHeader title="Spot details" back={()=>go('discover')} action={<button className="icon-btn"><Icon name="message" size={19}/></button>}/>
    <div className="detail-wrap">
      <div>
        <MapCanvas compact/>
        <div className="mt-5 flex items-start justify-between gap-3"><div><h2 className="detail-title">Murrays Bay Wharf</h2><p className="subtle mt-1"><Icon name="pin" size={15}/> North Shore, Auckland</p></div><span className="public-pill">Public</span></div>
        <div className="mt-4 flex gap-2"><FishTag>Snapper</FishTag><FishTag>Kahawai</FishTag><FishTag>Trevally</FishTag></div>
        <section className="content-card mt-5"><h3>About this spot</h3><p>A relaxed wharf spot with easy access and good shelter in light south-westerlies. Popular around dawn and dusk.</p>
          <div className="info-grid"><div><small>GOOD FOR</small><strong>Soft bait · Pilchards</strong></div><div><small>ACCESS</small><strong>Wharf · Easy walk</strong></div></div>
        </section>
        <section className="content-card mt-4"><h3>Access & safety</h3><p>Public parking is available on Beach Road. Wear a personal flotation device near the outer rail and keep the walkway clear.</p><div className="warning"><Icon name="alert" size={18}/><span>Check local conditions before leaving. Never fish alone in rough weather.</span></div></section>
      </div>
      <div>
        <section className="tide-card">
          <div className="flex items-start justify-between"><div><span className="eyebrow">TODAY · DEMO FORECAST</span><h3>Tide outlook</h3></div><Icon name="wave" className="text-[#18827d]" size={28}/></div>
          <div className="tide-chart"><svg viewBox="0 0 340 90"><path d="M0 65 C55 65,55 18,112 18 S170 75,226 75 S285 25,340 25" fill="none" stroke="#16817c" strokeWidth="3"/><path d="M0 65 C55 65,55 18,112 18 S170 75,226 75 S285 25,340 25 L340 90 L0 90Z" fill="url(#tideFill)"/><defs><linearGradient id="tideFill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4db4ac" stopOpacity=".25"/><stop offset="1" stopColor="#4db4ac" stopOpacity=".02"/></linearGradient></defs></svg><span className="now-line">NOW</span></div>
          <div className="tide-times"><div><small>HIGH</small><strong>6:42 AM</strong><span>2.8 m</span></div><div><small>LOW</small><strong>12:56 PM</strong><span>0.6 m</span></div><div><small>HIGH</small><strong>7:12 PM</strong><span>2.9 m</span></div></div>
          <div className="data-source"><span>Local time · Chart datum</span><span>Updated 8:15 AM</span><span>Source: Demo coastal model</span></div>
        </section>
        <p className="disclaimer">Predictions are for planning only and are not for navigation or safety decisions.</p>
        <PrimaryButton onClick={()=>go('createActivity')} className="mt-5 w-full">Plan an activity here</PrimaryButton>
      </div>
    </div>
  </div>;
}

function CreateSpot({ go, addSpot, toast }: { go:(p:Page)=>void; addSpot:(s:Spot)=>void; toast:(s:string)=>void }) {
  const [name,setName]=useState(''); const [area,setArea]=useState('North Shore'); const [privacy,setPrivacy]=useState<'Private'|'Public'>('Private'); const [placed,setPlaced]=useState(false);
  function submit(e:FormEvent){e.preventDefault(); if(!name||!placed){toast('Add a name and choose a map location');return;} addSpot({id:Date.now(),name,area,fish:['Snapper'],distance:'Saved spot',private:privacy==='Private'});toast('Spot created — ready to plan an activity');go('createActivity')}
  return <div><PageHeader title="Create a spot" subtitle="Save a place for your next trip" back={()=>go('discover')}/>
    <form onSubmit={submit} className="form-layout">
      <div><label className="field-label">1. Choose a location</label><div className="relative overflow-hidden rounded-2xl"><MapCanvas compact selected={placed?1:null} setSelected={()=>setPlaced(true)}/>{!placed&&<button type="button" onClick={()=>setPlaced(true)} className="place-hint"><Icon name="pin"/>Tap map to place pin</button>}</div><p className="field-help">{placed?'Pin placed · Coordinates visible only to permitted members':'You can adjust this later.'}</p></div>
      <div className="space-y-5"><label className="field-label">2. Add spot details</label><Field label="Spot name"><input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. My harbour ledge"/></Field><Field label="Area"><select value={area} onChange={e=>setArea(e.target.value)}><option>North Shore</option><option>East Auckland</option><option>West Auckland</option><option>Waitematā Harbour</option></select></Field><Field label="Notes (optional)"><textarea placeholder="Access, gear tips, or a useful landmark…" rows={3}/></Field>
        <div><label className="field-label">Visibility</label><div className="choice-grid">{(['Private','Public'] as const).map(x=><button type="button" key={x} onClick={()=>setPrivacy(x)} className={`choice ${privacy===x?'active':''}`}><Icon name={x==='Private'?'lock':'eye'} size={20}/><span><strong>{x}</strong><small>{x==='Private'?'Only you and invited friends':'Visible in Discover'}</small></span></button>)}</div>{privacy==='Public'&&<div className="warning coral"><Icon name="eye" size={18}/><span>Your exact spot location will be visible to everyone using FishingMate.</span></div>}</div>
        <PrimaryButton type="submit" className="w-full">Save spot & continue</PrimaryButton>
      </div>
    </form>
  </div>
}

function Activities({ activities, go, toggleJoin }: { activities:Activity[]; go:(p:Page)=>void; toggleJoin:(id:number)=>void }) {
  const [area,setArea]=useState('All areas'); const [when,setWhen]=useState('Any time');
  return <div><PageHeader title="Activities" subtitle="Find people to fish with" action={<PrimaryButton onClick={()=>go('createActivity')} className="header-create"><Icon name="plus" size={18}/> Create</PrimaryButton>}/>
    <div className="page-pad"><div className="filter-bar"><label><Icon name="calendar" size={17}/><select value={when} onChange={e=>setWhen(e.target.value)}><option>Any time</option><option>This weekend</option><option>Next 7 days</option></select></label><label><Icon name="pin" size={17}/><select value={area} onChange={e=>setArea(e.target.value)}><option>All areas</option><option>North Shore</option><option>East Auckland</option><option>Waitematā Harbour</option></select></label></div>
    <div className="section-title"><div><span>UPCOMING</span><h2>Open activities</h2></div><small>{activities.length} available</small></div>
    <div className="activity-grid">{activities.filter(a=>area==='All areas'||a.area===area).map(a=><ActivityCard key={a.id} activity={a} open={()=>go('activity')} toggleJoin={()=>toggleJoin(a.id)}/>)}</div>
    <div className="mt-8 rounded-2xl bg-[#e7f1ef] p-5"><h3 className="font-bold text-[#143a49]">Can’t find the right trip?</h3><p className="mt-1 text-sm text-[#61767b]">Pick one of your saved spots and invite your crew.</p><button onClick={()=>go('createActivity')} className="text-link mt-3">Create an activity <Icon name="chevron" size={16}/></button></div></div>
  </div>;
}

function ActivityDetails({ activity, go, toggleJoin, toast }: { activity:Activity; go:(p:Page)=>void; toggleJoin:()=>void; toast:(s:string)=>void }) {
  const [tasks,setTasks]=useState([{id:1,text:'Bring burley and bait',done:true,who:'Mia'},{id:2,text:'Check swell forecast',done:false,who:'You'},{id:3,text:'Pack spare headlamps',done:false,who:'Noah'}]);
  const [task,setTask]=useState(''); const [invite,setInvite]=useState(false);
  function addTask(e:FormEvent){e.preventDefault();if(!task)return;setTasks([...tasks,{id:Date.now(),text:task,done:false,who:'You'}]);setTask('');toast('Task added')}
  return <div><PageHeader title="Activity details" back={()=>go('activities')} action={<button onClick={()=>setInvite(true)} className="icon-btn"><Icon name="users"/></button>}/>
    <div className="detail-wrap">
      <div><div className="activity-hero"><span className="date-block"><b>25</b><small>MAY</small></span><div><span className="eyebrow">PUBLIC ACTIVITY</span><h2>{activity.title}</h2><p>Saturday · {activity.time}</p></div></div>
        <section className="content-card mt-4"><div className="flex items-center gap-3"><div className="spot-icon"><Icon name="pin"/></div><div><small className="eyebrow">FISHING SPOT</small><h3>{activity.spot}</h3><p>{activity.area}</p></div></div></section>
        <section className="content-card mt-4"><h3>Trip notes</h3><p>We’ll meet by the car park 15 minutes early. Beginners are welcome—bring warm layers and your own rod if you have one.</p></section>
        <div className="action-row"><PrimaryButton onClick={toggleJoin} className={activity.joined?'leave-btn':''}>{activity.joined?'Leave activity':'Join activity'}</PrimaryButton><button onClick={()=>setInvite(true)} className="secondary-btn"><Icon name="users" size={18}/>Invite friends</button></div>
      </div>
      <div><section className="content-card"><div className="flex justify-between"><div><span className="eyebrow">CREW · {activity.members}/{activity.max}</span><h3 className="mt-1">Fishing together</h3></div><div className="flex -space-x-2"><Avatar name="Mia Chen" size="sm"/><Avatar name="Noah Williams" size="sm"/><Avatar name="Ava Scott" size="sm"/></div></div><div className="host-row"><Avatar name="Mia Chen"/><div><strong>Mia Chen</strong><p>Host · North Shore</p></div><button onClick={()=>go('messages')} className="small-outline">Message</button></div></section>
        <section className="content-card mt-4"><div className="flex items-center justify-between"><div><span className="eyebrow">PREP TOGETHER</span><h3 className="mt-1">Checklist</h3></div><span className="text-sm font-semibold text-[#147b78]">{tasks.filter(t=>t.done).length}/{tasks.length} done</span></div>
          <div className="task-list">{tasks.map(t=><label key={t.id} className={t.done?'done':''}><input type="checkbox" checked={t.done} onChange={()=>setTasks(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><span className="custom-check"><Icon name="check" size={14}/></span><span><strong>{t.text}</strong><small>{t.who}</small></span></label>)}</div>
          <form onSubmit={addTask} className="add-task"><input value={task} onChange={e=>setTask(e.target.value)} placeholder="Add a task…"/><button aria-label="Add task"><Icon name="plus" size={18}/></button></form>
        </section>
      </div>
    </div>
    {invite&&<Modal title="Invite friends" close={()=>setInvite(false)}><div className="space-y-2">{['Ava Scott','Leo Martin','Sophie Taylor'].map(n=><div className="friend-pick" key={n}><Avatar name={n}/><span><strong>{n}</strong><small>Fishing buddy</small></span><button onClick={()=>{toast(`Invite sent to ${n}`);setInvite(false)}}>Invite</button></div>)}</div></Modal>}
  </div>
}

function CreateActivity({ spots, addActivity, go, toast }: { spots:Spot[]; addActivity:(a:Activity)=>void; go:(p:Page)=>void; toast:(s:string)=>void }) {
  const [step,setStep]=useState(1); const [spot,setSpot]=useState(spots[spots.length-1]?.name||''); const [title,setTitle]=useState(''); const [visibility,setVisibility]=useState('Public'); const [max,setMax]=useState(5);
  function create(e:FormEvent){e.preventDefault();if(!title){toast('Give your activity a name');return;}addActivity({id:Date.now(),title,area:'North Shore',date:'SAT, 01 JUN',time:'6:00 AM',members:1,max,host:'Jamie Walker',spot,joined:true});toast('Activity created — your crew can now join');go('activities')}
  return <div><PageHeader title="Create activity" subtitle={`Step ${step} of 2`} back={()=>step===2?setStep(1):go('activities')}/>
    <div className="progress"><i className="active"/><i className={step===2?'active':''}/></div>
    {step===1?<div className="narrow-form"><div className="section-title"><div><span>START WITH A SPOT</span><h2>Where are you fishing?</h2></div></div><div className="select-spots">{spots.map(s=><button key={s.id} onClick={()=>setSpot(s.name)} className={spot===s.name?'active':''}><div className="spot-icon"><Icon name={s.private?'lock':'pin'} size={18}/></div><span><strong>{s.name}</strong><small>{s.area} · {s.private?'Private':'Public'}</small></span><span className="radio"/></button>)}</div><button onClick={()=>go('createSpot')} className="secondary-btn mt-3 w-full"><Icon name="plus" size={18}/>Create a new spot</button><PrimaryButton disabled={!spot} onClick={()=>setStep(2)} className="mt-6 w-full">Continue</PrimaryButton></div>:
    <form onSubmit={create} className="narrow-form space-y-5"><div className="selected-spot"><Icon name="pin"/><span><small>SELECTED SPOT</small><strong>{spot}</strong></span><button type="button" onClick={()=>setStep(1)}>Change</button></div><Field label="Activity name"><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Saturday sunrise session"/></Field><div className="two-fields"><Field label="Date"><input type="date" defaultValue="2025-06-01"/></Field><Field label="Time"><input type="time" defaultValue="06:00"/></Field></div><Field label="What’s the plan?"><textarea rows={3} placeholder="Share meetup details, skill level, or what to bring…"/></Field><div><label className="field-label">Who can see this?</label><div className="visibility-tabs">{['Public','Friends','Invite only'].map(x=><button type="button" onClick={()=>setVisibility(x)} className={visibility===x?'active':''} key={x}>{x}</button>)}</div>{visibility==='Public'&&spots.find(s=>s.name===spot)?.private&&<div className="warning mt-3"><Icon name="lock" size={17}/><span>Only the general area is shown until someone joins.</span></div>}</div><Field label="Maximum people"><div className="stepper"><button type="button" onClick={()=>setMax(Math.max(2,max-1))}>−</button><b>{max}</b><button type="button" onClick={()=>setMax(Math.min(12,max+1))}>+</button></div></Field><PrimaryButton type="submit" className="w-full">Create activity</PrimaryButton></form>}
  </div>;
}

function Messages({ go }: { go:(p:Page)=>void }) {
  const [chat,setChat]=useState<string|null>(null); const [messages,setMessages]=useState([{id:1,from:'them',text:'Morning! Still keen for Saturday?'},{id:2,from:'me',text:'Definitely. I’ll bring the spare bait.'},{id:3,from:'them',text:'Perfect — see you at the car park at 5:15.'}]); const [text,setText]=useState('');
  const conversations=[{name:'Mia Chen',text:'Perfect — see you at the car park…',time:'9:42',unread:2},{name:'Noah Williams',text:'That tide window looks good.',time:'Tue',unread:0},{name:'Ava Scott',text:'Thanks for the invite!',time:'Mon',unread:0}];
  function send(e:FormEvent){e.preventDefault();if(!text.trim())return;setMessages([...messages,{id:Date.now(),from:'me',text:text.trim()}]);setText('')}
  if(chat)return <div className="chat-page"><PageHeader title={chat} subtitle="Online now" back={()=>setChat(null)} action={<button className="icon-btn"><Icon name="user" size={18}/></button>}/><div className="chat-body"><div className="day-divider">TODAY</div>{messages.map(m=><div key={m.id} className={`bubble ${m.from==='me'?'mine':''}`}>{m.text}<small>{m.from==='me'?'Now':'9:41'}</small></div>)}</div><form onSubmit={send} className="composer"><button type="button"><Icon name="plus"/></button><input value={text} onChange={e=>setText(e.target.value)} placeholder="Write a message…"/><button className="send-btn"><Icon name="send" size={18}/></button></form></div>;
  return <div><PageHeader title="Messages" subtitle="Your fishing friends" action={<button onClick={()=>go('friends')} className="icon-btn"><Icon name="users"/></button>}/><div className="page-pad max-w-3xl"><label className="search-box"><Icon name="search" size={18}/><input placeholder="Search conversations"/></label><div className="conversation-list">{conversations.map(c=><button onClick={()=>setChat(c.name)} key={c.name}><Avatar name={c.name} status={c.name==='Mia Chen'}/><span><strong>{c.name}</strong><small>{c.text}</small></span><span className="conversation-meta"><time>{c.time}</time>{c.unread>0&&<i>{c.unread}</i>}</span></button>)}</div><button onClick={()=>go('friends')} className="secondary-btn mt-6 w-full"><Icon name="users" size={18}/>Find friends</button></div></div>;
}

function Friends({ go, toast }: { go:(p:Page)=>void; toast:(s:string)=>void }) {
  const [requests,setRequests]=useState(['Sophie Taylor','James Park']); const [search,setSearch]=useState(''); const friends=['Mia Chen','Noah Williams','Ava Scott','Leo Martin'];
  function accept(n:string){setRequests(requests.filter(x=>x!==n));toast(`${n} is now your friend`)}
  return <div><PageHeader title="Friends" subtitle="Your trusted fishing crew" back={()=>go('profile')}/><div className="page-pad max-w-3xl"><label className="search-box"><Icon name="search" size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name"/></label>
    {requests.length>0&&<section className="mt-7"><div className="section-title"><div><span>NEW</span><h2>Friend requests</h2></div><small>{requests.length}</small></div><div className="request-list">{requests.map(n=><div key={n}><Avatar name={n}/><span><strong>{n}</strong><small>Auckland · 3 mutual friends</small></span><button onClick={()=>accept(n)} className="accept"><Icon name="check" size={16}/></button><button onClick={()=>setRequests(requests.filter(x=>x!==n))} className="reject"><Icon name="close" size={16}/></button></div>)}</div></section>}
    <section className="mt-7"><div className="section-title"><div><span>YOUR CREW</span><h2>Friends</h2></div><small>{friends.length}</small></div><div className="friend-list">{friends.filter(x=>x.toLowerCase().includes(search.toLowerCase())).map(n=><button key={n} onClick={()=>go('messages')}><Avatar name={n} status={n==='Mia Chen'}/><span><strong>{n}</strong><small>{n==='Mia Chen'?'Online now':'Auckland'}</small></span><Icon name="message" size={18}/></button>)}</div></section>
  </div></div>;
}

function Profile({ go }: { go:(p:Page)=>void }) {
  return <div><PageHeader title="Profile" action={<button className="icon-btn"><Icon name="settings"/></button>}/><div className="page-pad max-w-3xl"><div className="profile-hero"><Avatar name="Jamie Walker" size="lg"/><div><h2>Jamie Walker</h2><p>North Shore, Auckland</p><span>Weekend rock fisher</span></div><button className="small-outline">Edit</button></div><div className="stats"><div><b>8</b><span>Spots</span></div><div><b>12</b><span>Activities</span></div><div><b>24</b><span>Friends</span></div></div><div className="menu-card"><button onClick={()=>go('friends')}><span className="menu-icon"><Icon name="users"/></span><span><strong>Friends</strong><small>Requests and your fishing crew</small></span><Icon name="chevron"/></button><button onClick={()=>go('notifications')}><span className="menu-icon"><Icon name="bell"/></span><span><strong>Notifications</strong><small>Activity updates and invites</small></span><i className="menu-badge">3</i><Icon name="chevron"/></button><button><span className="menu-icon"><Icon name="lock"/></span><span><strong>Privacy</strong><small>Spot visibility and permissions</small></span><Icon name="chevron"/></button><button><span className="menu-icon"><Icon name="settings"/></span><span><strong>Preferences</strong><small>Units, alerts and appearance</small></span><Icon name="chevron"/></button></div><div className="safety-card"><Icon name="alert"/><div><strong>Fish safe, come home safe</strong><p>Always check the marine forecast and tell someone your plan.</p></div></div></div></div>;
}

function Notifications({ go }: { go:(p:Page)=>void }) {
  return <div><PageHeader title="Notifications" subtitle="What’s happening with your crew" back={()=>go('profile')} action={<button className="text-link">Mark all read</button>}/><div className="page-pad max-w-3xl"><div className="notification-list">
    <button onClick={()=>go('activity')} className="unread"><span className="notif-icon coral"><Icon name="users"/></span><span><strong>Mia invited you to “Sunrise snapper session”</strong><small>10 minutes ago</small></span><i/></button>
    <button onClick={()=>go('friends')} className="unread"><span className="notif-icon teal"><Icon name="user"/></span><span><strong>Sophie Taylor sent you a friend request</strong><small>2 hours ago</small></span><i/></button>
    <button onClick={()=>go('activity')} className="unread"><span className="notif-icon sand"><Icon name="check"/></span><span><strong>Noah completed “Bring burley and bait”</strong><small>Yesterday</small></span><i/></button>
    <button><span className="notif-icon teal"><Icon name="wave"/></span><span><strong>Your saved activity is coming up this Saturday</strong><small>Yesterday</small></span></button>
  </div></div></div>
}

function Field({ label, children }: { label:string; children:ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function EmptyState({ title,text }: { title:string;text:string }) { return <div className="empty-state"><span><Icon name="search" size={25}/></span><h3>{title}</h3><p>{text}</p></div> }
function Modal({ title,close,children }: { title:string;close:()=>void;children:ReactNode }) { return <div className="modal-backdrop" onMouseDown={close}><div className="modal" onMouseDown={e=>e.stopPropagation()}><div className="flex items-center justify-between"><h2>{title}</h2><button onClick={close} className="icon-btn"><Icon name="close"/></button></div><div className="mt-5">{children}</div></div></div> }

export default function App() {
  const [page,setPage]=useState<Page>('discover');
  const [spots,setSpots]=useState<Spot[]>(initialSpots);
  const [activities,setActivities]=useState<Activity[]>(initialActivities);
  const [notice,setNotice]=useState('');
  const showToast=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(''),2600)};
  const toggleJoin=(id:number)=>setActivities(as=>as.map(a=>a.id===id?{...a,joined:!a.joined,members:a.members+(a.joined?-1:1)}:a));
  const activeActivity=useMemo(()=>activities.find(a=>a.joined)||activities[0],[activities]);
  const go=(p:Page)=>{setPage(p);window.scrollTo({top:0,behavior:'smooth'})};
  const nav=[['discover','compass','Discover'],['activities','calendar','Activities'],['messages','message','Messages'],['profile','user','Profile']] as const;
  const activeNav=page==='spot'||page==='createSpot'?'discover':page==='activity'||page==='createActivity'?'activities':page==='friends'||page==='notifications'?'profile':page;
  return <div className="app-shell">
    <aside className="desktop-nav"><div className="brand"><span><Icon name="wave" size={22}/></span><b>FishingMate</b></div><nav>{nav.map(([p,i,l])=><button key={p} onClick={()=>go(p)} className={activeNav===p?'active':''}><Icon name={i}/><span>{l}</span>{p==='messages'&&<i>2</i>}</button>)}</nav><div className="nav-profile"><Avatar name="Jamie Walker" size="sm"/><span><strong>Jamie Walker</strong><small>North Shore</small></span></div></aside>
    <main>{page==='discover'&&<Discover spots={spots} go={go} toast={showToast}/>}
      {page==='spot'&&<SpotDetails go={go}/>}
      {page==='createSpot'&&<CreateSpot go={go} addSpot={s=>setSpots([...spots,s])} toast={showToast}/>}
      {page==='activities'&&<Activities activities={activities} go={go} toggleJoin={id=>{toggleJoin(id);showToast(activities.find(a=>a.id===id)?.joined?'You left the activity':'You’re going! Activity added to your plans')}}/>}
      {page==='activity'&&<ActivityDetails activity={activeActivity} go={go} toggleJoin={()=>{toggleJoin(activeActivity.id);showToast(activeActivity.joined?'You left the activity':'You’re going!')}} toast={showToast}/>}
      {page==='createActivity'&&<CreateActivity spots={spots} addActivity={a=>setActivities([a,...activities])} go={go} toast={showToast}/>}
      {page==='messages'&&<Messages go={go}/>}
      {page==='friends'&&<Friends go={go} toast={showToast}/>}
      {page==='profile'&&<Profile go={go}/>}
      {page==='notifications'&&<Notifications go={go}/>}
    </main>
    <nav className="mobile-nav">{nav.map(([p,i,l])=><button key={p} onClick={()=>go(p)} className={activeNav===p?'active':''}><span className="relative"><Icon name={i}/>{p==='messages'&&<i>2</i>}</span><small>{l}</small></button>)}</nav>
    {notice&&<Toast message={notice}/>}
  </div>
}
