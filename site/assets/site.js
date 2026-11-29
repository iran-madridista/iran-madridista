(() => {
  const $ = (selector, root=document) => root.querySelector(selector);
  const page = document.body.dataset.page || 'home';
  const esc = (value='') => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const nav = [
    ['index.html','خانه','home'], ['matches.html','مسابقات','matches'], ['standings.html','جدول لیگ','standings'], ['squad.html','تیم','squad'], ['news.html','اخبار','news']
  ];
  $('#site-header').innerHTML = `<header class="site-header"><div class="header-inner container"><a class="brand" href="./index.html"><img class="brand-mark" src="./assets/brand-mark.svg" alt="IM"><span class="brand-copy"><strong>IRAN MADRIDISTA</strong><small>REAL MADRID · FAN COMMUNITY</small></span></a><button class="mobile-menu" id="menu-toggle" aria-label="باز کردن فهرست">☰</button><nav class="main-nav" id="main-nav">${nav.map(([href,label,key])=>`<a class="nav-link ${page===key?'active':''}" href="./${href}">${label}</a>`).join('')}</nav><a class="header-cta" href="https://www.realmadrid.com/" target="_blank" rel="noopener">وب‌سایت رسمی ↗</a></div></header>`;
  $('#site-footer').innerHTML = `<footer class="footer"><div class="container"><div class="footer-inner"><strong>IRAN MADRIDISTA</strong><div class="footer-links"><a href="./matches.html">مسابقات</a><a href="./standings.html">جدول لیگ</a><a href="./squad.html">بازیکنان</a><a href="https://www.realmadrid.com/" target="_blank" rel="noopener">رئال مادرید ↗</a></div><small>یک پروژه هواداری مستقل؛ نه وب‌سایت رسمی باشگاه.</small></div><p class="disclaimer">اطلاعات مسابقات از API-Football دریافت می‌شود و ممکن است با تأخیر به‌روزرسانی شود. داده‌های سایت طبق زمان‌بندی GitHub Actions همگام‌سازی می‌شوند.</p></div></footer>`;
  $('#menu-toggle').addEventListener('click',()=>$('#main-nav').classList.toggle('open'));

  const emptyState = (title, message='') => `<div class="state-card"><strong>${esc(title)}</strong><p>${esc(message)}</p></div>`;
  const dateFmt = (timestamp) => {
    if (!timestamp) return 'زمان نامشخص';
    try { return new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(timestamp*1000)); }
    catch { return new Date(timestamp*1000).toLocaleString('fa-IR'); }
  };
  const statusLabel = (short) => ({NS:'برگزار نشده',TBD:'زمان نامشخص','1H':'نیمه اول',HT:'بین دو نیمه','2H':'نیمه دوم',ET:'وقت اضافه',P:'ضربات پنالتی',FT:'پایان بازی',AET:'پایان وقت اضافه',PEN:'پایان پنالتی',LIVE:'زنده',PST:'به تعویق افتاده',CANC:'لغو شده',ABD:'متوقف شده',SUSP:'معلق'})[short] || short || 'نامشخص';
  const isPlayed = f => ['FT','AET','PEN'].includes(f?.fixture?.status?.short);
  const isLive = f => ['1H','HT','2H','ET','P','LIVE'].includes(f?.fixture?.status?.short);
  const teamHTML = (team, side='') => `<div class="team ${side}">${team?.logo?`<img src="${esc(team.logo)}" alt="" loading="lazy">`:''}<b>${esc(team?.name||'نامشخص')}</b></div>`;
  const matchCard = f => {
    const id=f?.fixture?.id; const status=f?.fixture?.status?.short; const played=isPlayed(f)||isLive(f);
    const score=played?`<div class="score"><span>${f.goals?.home ?? '–'}</span><i>:</i><span>${f.goals?.away ?? '–'}</span></div>`:`<div class="score pending">VS</div>`;
    return `<a class="match-card" href="./match.html?id=${encodeURIComponent(id||'')}"><div class="match-meta"><span>${esc(f.league?.name||'مسابقات')}</span><span class="pill ${isLive(f)?'live':''}">${esc(statusLabel(status))}</span></div><div class="teams">${teamHTML(f.teams?.home)}${score}${teamHTML(f.teams?.away,'away')}</div><div class="match-bottom"><span>${esc(dateFmt(f.fixture?.timestamp))}</span><span>جزئیات مسابقه ←</span></div></a>`;
  };
  const loadJSON = async file => {
    try { const r=await fetch(`./data/${file}`,{cache:'no-store'}); if(!r.ok) throw new Error('missing'); return await r.json(); }
    catch { return null; }
  };
  const getFixtures = async () => { const d=await loadJSON('fixtures.json'); return Array.isArray(d?.response)?d.response:[]; };
  const setApiBadge = meta => {
    const el=$('#api-badge'); if(!el) return;
    if(meta?.error) el.innerHTML=`<span class="api-state"><i></i> پلن API به فصل جاری دسترسی ندارد</span>`;
    else if(meta?.updatedAt) el.innerHTML=`<span class="api-state ok"><i></i> آخرین همگام‌سازی: ${esc(new Date(meta.updatedAt).toLocaleString('fa-IR'))}</span>`;
    else el.innerHTML=`<span class="api-state"><i></i> منتظر اولین همگام‌سازی API</span>`;
  };
  const pageTitle = (eyebrow,title,description='') => `<div class="section-head"><div><span class="eyebrow">${esc(eyebrow)}</span><h2>${esc(title)}</h2><p>${esc(description)}</p></div></div>`;

  async function home(){
    const main=$('#app');
    main.innerHTML=`<section class="hero"><div class="hero-grid container"><div><div class="hero-kicker">● خانه هواداران رئال مادرید</div><h1>فراتر از یک تیم؛<br><em>یک میراث ابدی.</em></h1><p>همراه با مسابقات، نتایج، جدول و اطلاعات بازیکنان رئال مادرید؛ همه در یک خانه برای مادریدیستاهای ایران.</p><div class="actions"><a class="btn btn-dark" href="./matches.html">مشاهده مسابقات ←</a><a class="btn btn-line" href="./squad.html">آشنایی با تیم</a></div><div class="hero-foot"><span id="api-badge"><span class="api-state"><i></i> در حال بررسی داده‌ها</span></span><span>یک جامعه هواداری مستقل</span></div></div><div class="hero-art"><div class="orbit a"></div><div class="orbit b"></div><div class="crest"><span class="crown">♛</span><b>IM</b><small>MADRIDISTA</small></div><div class="stamp">HALA<br> MADRID</div></div></div><div class="gold-line"></div></section><div class="container page"><div class="quick-grid"><div class="quick-card"><span class="quick-symbol">⚽</span><div><b>مسابقات رئال</b><small>برنامه و نتایج</small></div><a href="./matches.html">مشاهده ←</a></div><div class="quick-card"><span class="quick-symbol">🏆</span><div><b>لالیگا</b><small>جدول و جایگاه تیم</small></div><a href="./standings.html">مشاهده ←</a></div><div class="quick-card"><span class="quick-symbol">👥</span><div><b>ترکیب تیم</b><small>بازیکنان تیم اول</small></div><a href="./squad.html">مشاهده ←</a></div></div><section class="section"><div class="section-head"><div><span class="eyebrow">MATCH CENTER</span><h2>مرکز مسابقات</h2><p>آخرین نتایج و بازی‌های پیش‌روی رئال مادرید</p></div><a class="section-link" href="./matches.html">همه مسابقات ←</a></div><div id="home-fixtures" class="matches-grid">${emptyState('در حال دریافت مسابقات…')}</div></section><section class="feature"><div><span class="eyebrow">OUR COLORS · OUR PRIDE</span><h2>از مادرید تا ایران،<br><em>یک عشق مشترک.</em></h2><p>Iran Madridista یک پروژه هواداری مستقل است؛ برای دنبال‌کردن فوتبال، آمار و لحظه‌های فراموش‌نشدنی رئال مادرید.</p></div><div class="feature-mark">H<br>M</div></section><section class="api-note"><div><span class="eyebrow">DATA TRANSPARENCY</span><h3>اطلاعات از کجا می‌آیند؟</h3><p>اطلاعات مسابقات، جدول و بازیکنان از API-Football دریافت می‌شوند. به دلیل میزبانی استاتیک GitHub Pages، داده‌ها با GitHub Actions همگام‌سازی می‌شوند؛ این سایت داده زنده ثانیه‌ای ندارد.</p></div><span id="api-badge-bottom" class="api-state"><i></i> آماده‌سازی</span></section></div>`;
    const [fixtures,meta]=await Promise.all([getFixtures(),loadJSON('metadata.json')]);
    const now=Date.now()/1000; const upcoming=fixtures.filter(f=>f.fixture?.timestamp>=now&&!isPlayed(f)).sort((a,b)=>a.fixture.timestamp-b.fixture.timestamp); const recent=fixtures.filter(f=>isPlayed(f)).sort((a,b)=>b.fixture.timestamp-a.fixture.timestamp);
    const chosen=[...upcoming.slice(0,3),...recent.slice(0,1)];
    $('#home-fixtures').innerHTML=chosen.length?chosen.map(matchCard).join(''):emptyState(meta?.error?'داده‌های فصل جاری فعلاً قابل دریافت نیست':'فعلاً مسابقه‌ای در داده‌های ذخیره‌شده نیست',meta?.error?'پلن رایگان API-Football به فصل ۲۰۲۶/۲۷ دسترسی ندارد. برای دریافت برنامه و نتایج امسال، پلنی با دسترسی به فصل جاری لازم است.':'بعد از اولین اجرای موفق همگام‌سازی، برنامه و نتایج اینجا نمایش داده می‌شود.');
    setApiBadge(meta); const b=$('#api-badge-bottom'); if(b) b.innerHTML=meta?.error?`<span class="api-state"><i></i> محدودیت دسترسی فصل جاری در API-Football</span>`:meta?.updatedAt?`<span class="api-state ok"><i></i> به‌روزرسانی ${esc(new Date(meta.updatedAt).toLocaleString('fa-IR'))}</span>`:`<span class="api-state"><i></i> هنوز همگام‌سازی نشده</span>`;
  }
  async function matches(){
    const main=$('#app'); main.className='container page inner-page';
    main.innerHTML=`${pageTitle('MATCH CENTER','مسابقات رئال مادرید','برنامه، نتایج و جزئیات مسابقات تیم.') }<div class="filters"><button class="filter active" data-filter="all">همه</button><button class="filter" data-filter="upcoming">بازی‌های پیش‌رو</button><button class="filter" data-filter="played">بازی‌های انجام‌شده</button></div><div id="matches-list" class="matches-grid">${emptyState('در حال دریافت مسابقات…')}</div><p class="disclaimer">اطلاعات طبق زمان‌بندی همگام‌سازی سایت به‌روزرسانی می‌شود؛ ممکن است نتایج بازی‌های تازه با کمی تأخیر نمایش داده شوند.</p>`;
    const [items,meta]=await Promise.all([getFixtures(),loadJSON('metadata.json')]); let filter='all';
    const draw=()=>{let filtered=items.filter(f=>filter==='all'||(filter==='played'?isPlayed(f):(!isPlayed(f)&&f.fixture?.timestamp>Date.now()/1000))); filtered.sort((a,b)=>b.fixture.timestamp-a.fixture.timestamp); $('#matches-list').innerHTML=filtered.length?filtered.map(matchCard).join(''):emptyState(meta?.error?'داده‌های فصل جاری در دسترس نیست':'مسابقه‌ای پیدا نشد',meta?.error?'پلن رایگان API-Football فصل ۲۰۲۶/۲۷ را پوشش نمی‌دهد. با ارتقای پلن دارای دسترسی به فصل جاری، اطلاعات مسابقات نمایش داده می‌شود.':'با فیلتر دیگری بررسی کن یا بعداً دوباره سر بزن.');};
    document.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{filter=btn.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b===btn));draw();})); draw();
  }
  async function standings(){
    const main=$('#app'); main.className='container page inner-page';
    main.innerHTML=`${pageTitle('LEAGUE TABLE','جدول رقابت‌ها','جایگاه تیم‌ها در رقابت‌های اروپایی.') }<div class="filters"><button class="filter active" data-league="laliga">لالیگا</button><button class="filter" data-league="ucl">لیگ قهرمانان</button></div><div id="standings-content">${emptyState('در حال دریافت جدول…')}</div>`;
    const [la,ucl,meta]=await Promise.all([loadJSON('standings-laliga.json'),loadJSON('standings-ucl.json'),loadJSON('metadata.json')]);
    const render=(data)=>{
      const group=data?.response?.[0]?.league?.standings?.[0]||[];
      if(!group.length) return emptyState(meta?.error?'جدول فصل جاری قابل دریافت نیست':'جدول فعلاً در دسترس نیست',meta?.error?'پلن رایگان API-Football به فصل ۲۰۲۶/۲۷ دسترسی ندارد. برای دریافت جدول امسال به پلن دارای دسترسی به فصل جاری نیاز است.':'ممکن است سرویس داده، اطلاعات این رقابت را ارائه نکند.');
      return `<div class="table-wrap"><table><thead><tr><th>#</th><th>تیم</th><th>بازی</th><th>برد</th><th>مساوی</th><th>باخت</th><th>گل</th><th>امتیاز</th></tr></thead><tbody>${group.map(row=>`<tr class="${row.team?.id===541?'highlight':''}"><td>${esc(row.rank)}</td><td><div class="club-cell">${row.team?.logo?`<img src="${esc(row.team.logo)}" alt="" loading="lazy">`:''}<span>${esc(row.team?.name||'')}</span></div></td><td>${esc(row.all?.played)}</td><td>${esc(row.all?.win)}</td><td>${esc(row.all?.draw)}</td><td>${esc(row.all?.lose)}</td><td>${esc(row.all?.goals?.for)}:${esc(row.all?.goals?.against)}</td><td><b>${esc(row.points)}</b></td></tr>`).join('')}</tbody></table></div>`;
    };
    const draw=key=>$('#standings-content').innerHTML=render(key==='ucl'?ucl:la);
    document.querySelectorAll('[data-league]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-league]').forEach(b=>b.classList.toggle('active',b===btn));draw(btn.dataset.league);})); draw('laliga');
  }
  async function squad(){
    const main=$('#app'); main.className='container page inner-page';
    main.innerHTML=`${pageTitle('FIRST TEAM','بازیکنان رئال مادرید','فهرست تیم اول بر اساس داده‌های سرویس فوتبال.') }<div id="squad-content" class="player-grid">${emptyState('در حال دریافت بازیکنان…')}</div>`;
    const [data,meta]=await Promise.all([loadJSON('squad.json'),loadJSON('metadata.json')]); const players=data?.response?.[0]?.players||[];
    $('#squad-content').innerHTML=players.length?players.map(p=>`<article class="player-card"><div class="player-top">${p.photo?`<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy">`:'<span>⚽</span>'}</div><div class="player-info"><b>${esc(p.name)}</b><small>${esc(p.position||'پست نامشخص')} · شماره ${esc(p.number??'—')}</small></div></article>`).join(''):emptyState('فهرست بازیکنان در دسترس نیست',meta?.error?'محدودیت پلن API-Football مانع دریافت اطلاعات فصل جاری است.':'پس از اجرای همگام‌سازی داده‌ها، فهرست بازیکنان اینجا نمایش داده می‌شود.');
  }
  async function news(){
    const main=$('#app'); main.className='container page inner-page';
    main.innerHTML=`${pageTitle('EDITORIAL','اخبار و منابع رسمی','برای جلوگیری از انتشار خبر نادرست، این بخش فعلاً به منابع رسمی باشگاه پیوند می‌دهد.') }<div class="news-grid"><article class="news-card"><small>منبع رسمی باشگاه</small><h3>اخبار رئال مادرید</h3><p>خبرها، اطلاعیه‌ها و گزارش‌های رسمی باشگاه را در وب‌سایت اصلی دنبال کن.</p><a href="https://www.realmadrid.com/en-US/news" target="_blank" rel="noopener">مشاهده اخبار رسمی ↗</a></article><article class="news-card"><small>مسابقات و نتایج</small><h3>مرکز مسابقات Iran Madridista</h3><p>برنامه مسابقات و نتایج ثبت‌شده در سرویس داده فوتبال را مشاهده کن.</p><a href="./matches.html">رفتن به مسابقات ←</a></article><article class="news-card"><small>رسانه رسمی</small><h3>ویدئوها و محتوای باشگاه</h3><p>محتوا و ویدئوهای منتشرشده توسط رسانه رسمی رئال مادرید.</p><a href="https://www.realmadrid.com/en-US" target="_blank" rel="noopener">وب‌سایت رسمی ↗</a></article></div><p class="disclaimer">API-Football سرویس داده مسابقات است و در این نسخه منبع خبرگزاری متصل نشده است؛ به همین دلیل خبرهای خودکار یا تأییدنشده نمایش داده نمی‌شوند.</p>`;
  }
  async function matchDetail(){
    const main=$('#app'); main.className='container page inner-page';
    main.innerHTML=emptyState('در حال دریافت جزئیات مسابقه…');
    const id=new URLSearchParams(location.search).get('id'); const items=await getFixtures(); const f=items.find(item=>String(item.fixture?.id)===String(id));
    if(!id||!f){main.innerHTML=emptyState('مسابقه پیدا نشد','ممکن است مسابقه خارج از بازه داده‌های ذخیره‌شده باشد. از صفحه مسابقات دوباره انتخاب کن.');return;}
    const played=isPlayed(f)||isLive(f); const score=played?`${f.goals?.home??'–'} : ${f.goals?.away??'–'}`:'VS';
    main.innerHTML=`<a class="section-link" href="./matches.html">← بازگشت به مسابقات</a><section class="detail-hero" style="margin-top:16px"><span class="eyebrow">${esc(f.league?.name||'MATCH DETAILS')}</span><h1>جزئیات مسابقه</h1><div class="detail-score">${f.teams?.home?.logo?`<img src="${esc(f.teams.home.logo)}" alt="">`:''}<strong>${esc(f.teams?.home?.name)}</strong><b>${esc(score)}</b><strong>${esc(f.teams?.away?.name)}</strong>${f.teams?.away?.logo?`<img src="${esc(f.teams.away.logo)}" alt="">`:''}</div><div class="detail-meta"><span>${esc(dateFmt(f.fixture?.timestamp))}</span><span>${esc(statusLabel(f.fixture?.status?.short))}</span><span>${esc(f.fixture?.venue?.name||'ورزشگاه نامشخص')}</span></div></section><div class="news-card"><h3>اطلاعات مسابقه</h3><p>رقابت: ${esc(f.league?.name||'—')} · هفته: ${esc(f.league?.round||'—')}</p><p>داور: ${esc(f.fixture?.referee||'ثبت نشده')}</p><p>وضعیت: ${esc(statusLabel(f.fixture?.status?.short))}</p><p class="disclaimer">این صفحه از داده‌های همگام‌سازی‌شده مسابقات استفاده می‌کند؛ رویدادها و آمار لحظه‌ای در نسخه GitHub Pages فعال نیستند.</p></div>`;
  }
  const run={home,matches,standings,squad,news,match:matchDetail};
  (run[page]||home)().catch(err=>{const app=$('#app');if(app)app.innerHTML=emptyState('بارگذاری صفحه با خطا روبه‌رو شد','اتصال اینترنت یا فایل‌های داده را بررسی کن.');console.error(err);});
})();
