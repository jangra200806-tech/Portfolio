// Shared premium light blog design system.
// INDEX_STYLE is used by /blog and POST_STYLE is used by /blog/:slug.
// Both files include the same clean base so the public blog feels like one product.

const BASE_STYLE = `
:root{
  --bg:#f9f8ff;
  --bg-2:#f3f0ff;
  --card:#ffffff;
  --ink:#252040;
  --tx:#302b4d;
  --mut:#6d6787;
  --soft:#f6f3ff;
  --line:#e9e4f7;
  --lav:#8b7cf6;
  --lav-deep:#6c5ce7;
  --lav-soft:#efeaff;
  --blue:#8ecdf7;
  --blue-deep:#4e9fdc;
  --blue-soft:#eaf6ff;
  --pink:#f7b7d4;
  --pink-deep:#e283b3;
  --pink-soft:#fff0f7;
  --mint:#7dd8c4;
  --grad:linear-gradient(135deg,#8b7cf6 0%,#7cc4fa 55%,#f7b7d4 100%);
  --grad-2:linear-gradient(135deg,#6c5ce7 0%,#5aaee8 60%,#e88fbc 100%);
  --grad-soft:linear-gradient(135deg,#f1edff 0%,#ecf7ff 52%,#fff1f8 100%);
  --shadow:0 20px 55px rgba(103,84,188,.10),0 4px 14px rgba(103,84,188,.05);
  --shadow-hover:0 28px 70px rgba(103,84,188,.16),0 8px 22px rgba(124,196,250,.12);
  --radius:24px;
  --font-body:'DM Sans',Poppins,system-ui,-apple-system,Segoe UI,sans-serif;
  --font-head:'Sora','DM Sans',Poppins,system-ui,sans-serif;
}
*{box-sizing:border-box;margin:0;padding:0}
[hidden]{display:none!important}
html{scroll-behavior:smooth;scroll-padding-top:96px;-webkit-text-size-adjust:100%}
body{font-family:var(--font-body);color:var(--tx);background:var(--bg);line-height:1.65;overflow-x:hidden;min-height:100vh;position:relative}
body::before{content:"";position:fixed;inset:0;z-index:-2;background:
  radial-gradient(640px 420px at 4% -4%,rgba(139,124,246,.20),transparent 70%),
  radial-gradient(560px 420px at 100% 8%,rgba(142,205,247,.22),transparent 72%),
  radial-gradient(620px 500px at 72% 86%,rgba(247,183,212,.20),transparent 72%),
  linear-gradient(180deg,#fbfaff 0%,#f8f7ff 48%,#fbf9ff 100%)}
body::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.35;background-image:radial-gradient(rgba(108,92,231,.15) 1px,transparent 1px);background-size:28px 28px;mask-image:linear-gradient(180deg,#000 0%,transparent 58%)}
a{color:inherit;text-decoration:none}
img{max-width:100%}
button,input{font:inherit}
button{cursor:pointer}
::selection{background:#e4dcff;color:#2d2555}
:focus-visible{outline:3px solid rgba(124,196,250,.75);outline-offset:3px;border-radius:8px}
.skip{position:absolute;left:-9999px;top:0;background:var(--card);padding:10px 16px;border-radius:0 0 12px 0;z-index:99}
.skip:focus{left:0}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.wrap{width:min(1160px,calc(100% - 40px));margin:0 auto}

/* Navigation */
.site-nav{position:fixed;top:0;left:0;right:0;z-index:50;background:rgba(255,255,255,.82);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-bottom:1px solid rgba(233,228,247,.9)}
.site-nav .wrap{height:74px;display:flex;align-items:center;gap:18px}
.logo{font-family:var(--font-head);font-weight:800;font-size:1.32rem;letter-spacing:-.03em;color:var(--ink);display:inline-flex;align-items:center;gap:2px;flex:none}
.logo i{font-style:normal;background:var(--grad-2);-webkit-background-clip:text;background-clip:text;color:transparent}
.site-nav .links{display:flex;align-items:center;gap:4px;margin-left:auto}
.site-nav .links a{padding:8px 12px;border-radius:999px;font-size:.92rem;font-weight:500;color:#5f5979;transition:color .2s,background .2s}
.site-nav .links a:hover{color:var(--lav-deep);background:var(--lav-soft)}
.site-nav .links a[href="/#blog"],.site-nav .links a[href="/blog"]{color:var(--lav-deep);background:var(--lav-soft);font-weight:600}
.site-nav .cta{flex:none;padding:10px 18px;border-radius:999px;background:var(--grad-2);color:#fff;font-weight:700;font-size:.9rem;box-shadow:0 10px 24px rgba(108,92,231,.24);transition:transform .2s,box-shadow .2s}
.site-nav .cta:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(108,92,231,.32)}
#mb{display:none;flex:none;width:42px;height:42px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:1.15rem}
footer{position:relative;z-index:1;margin-top:24px;padding:36px 20px 42px;text-align:center;color:var(--mut);font-size:.9rem;border-top:1px solid var(--line);background:rgba(255,255,255,.55)}
footer .fl2{display:flex;justify-content:center;flex-wrap:wrap;gap:8px 24px;margin-bottom:14px}
footer .fl2 a{font-weight:600;color:#554e73;transition:color .2s}
footer .fl2 a:hover{color:var(--lav-deep)}

/* Shared buttons / pills */
.grad{background:var(--grad-2);-webkit-background-clip:text;background-clip:text;color:transparent}
.eyebrow,.eye{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;background:var(--lav-soft);border:1px solid #e0d8ff;color:var(--lav-deep);font-size:.78rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase}
.eyebrow::before,.eye::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--grad-2);box-shadow:0 0 0 4px rgba(139,124,246,.14)}
.btn,.fl,.backlink{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;font-weight:700;transition:transform .2s,box-shadow .2s,background .2s,color .2s}
.btn{padding:12px 22px;background:var(--grad-2);color:#fff!important;box-shadow:0 12px 26px rgba(108,92,231,.22);border:0}
.btn:hover{transform:translateY(-2px);box-shadow:0 16px 34px rgba(108,92,231,.30)}
.sec{position:relative;z-index:1;padding:112px 0 54px}

@media(max-width:960px){
  .site-nav .wrap{height:68px;gap:10px}
  .site-nav .links{display:none;position:absolute;top:100%;left:16px;right:16px;margin:0;padding:12px;border-radius:20px;background:rgba(255,255,255,.98);border:1px solid var(--line);box-shadow:var(--shadow);flex-direction:column;align-items:stretch;gap:2px}
  .site-nav .links.open{display:flex}
  .site-nav .links a{padding:11px 14px;border-radius:12px}
  .site-nav .cta{margin-left:auto}
  #mb{display:grid;place-items:center}
  .sec{padding-top:98px}
}
@media(max-width:560px){
  .wrap{width:min(100% - 28px,1160px)}
  .site-nav .cta{display:none}
  .logo{font-size:1.22rem}
  .sec{padding-top:92px}
  .site-nav .wrap{height:64px}
}
`;

const INDEX_STYLE = BASE_STYLE + `
/* Listing hero */
.hero{position:relative;border-radius:34px;padding:clamp(28px,5vw,56px);background:linear-gradient(135deg,rgba(255,255,255,.94),rgba(246,243,255,.9) 52%,rgba(255,240,248,.88));border:1px solid rgba(233,228,247,.95);box-shadow:var(--shadow);overflow:hidden;margin-bottom:26px}
.hero::before{content:"";position:absolute;width:340px;height:340px;border-radius:50%;right:-120px;top:-140px;background:radial-gradient(circle,rgba(139,124,246,.34),rgba(139,124,246,0) 68%);pointer-events:none}
.hero::after{content:"";position:absolute;width:300px;height:300px;border-radius:50%;left:34%;bottom:-200px;background:radial-gradient(circle,rgba(247,183,212,.45),rgba(247,183,212,0) 68%);pointer-events:none}
.hero-grid{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(260px,.65fr);gap:34px;align-items:center}
.hero .eye{background:rgba(255,255,255,.75)}
.hero h1{font-family:var(--font-head);font-size:clamp(2.2rem,5.2vw,4rem);line-height:1.06;letter-spacing:-.045em;color:var(--ink);margin:16px 0 14px}
.hero h1 span{background:var(--grad-2);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero .lead{font-size:clamp(1rem,1.7vw,1.13rem);color:#5d5778;max-width:640px;margin-bottom:22px;line-height:1.75}
.hero-stats{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.hero-stat{display:flex;align-items:baseline;gap:7px;padding:9px 14px;border-radius:14px;background:rgba(255,255,255,.78);border:1px solid var(--line);color:var(--mut);font-size:.82rem}
.hero-stat b{font-family:var(--font-head);font-size:1.03rem;color:var(--ink)}
.hero-art{position:relative;min-height:250px;display:grid;place-items:center}
.hero-art::before{content:"";position:absolute;width:200px;height:200px;border-radius:38px;background:var(--grad);filter:blur(2px);opacity:.22;transform:rotate(-9deg);animation:floaty 7s ease-in-out infinite}
.hero-art-card{position:relative;width:min(100%,265px);padding:22px;border-radius:26px;background:rgba(255,255,255,.92);border:1px solid rgba(233,228,247,.95);box-shadow:0 24px 60px rgba(103,84,188,.16);backdrop-filter:blur(8px);transform:rotate(2deg)}
.hero-art-card small{display:inline-flex;padding:4px 10px;border-radius:999px;background:var(--pink-soft);color:#b65b89;font-weight:700;font-size:.7rem;letter-spacing:.08em;text-transform:uppercase}
.hero-art-card h3{font-family:var(--font-head);color:var(--ink);font-size:1.15rem;line-height:1.35;margin:10px 0 7px;letter-spacing:-.02em}
.hero-art-card p{font-size:.82rem;color:var(--mut);line-height:1.55}
.hero-art-lines{display:flex;gap:5px;margin-top:15px}
.hero-art-lines i{height:7px;border-radius:99px;background:var(--lav-soft);flex:1}
.hero-art-lines i:nth-child(1){background:var(--lav);flex:1.5}
.hero-art-lines i:nth-child(2){background:var(--blue);flex:1.1}
.hero-art-lines i:nth-child(3){background:var(--pink);flex:.7}
.hero-chip{position:absolute;padding:7px 12px;border-radius:999px;background:#fff;border:1px solid var(--line);box-shadow:0 10px 24px rgba(103,84,188,.12);font-size:.76rem;font-weight:700;color:#514a70;white-space:nowrap}
.hero-chip.c1{top:6px;left:2px;animation:floaty 5.8s ease-in-out infinite}
.hero-chip.c2{right:0;bottom:26px;animation:floaty 6.8s ease-in-out -1.2s infinite}
.hero-chip.c3{left:8px;bottom:10px;animation:floaty 7.4s ease-in-out -.6s infinite}

/* Search */
.blog-search{display:flex;gap:10px;align-items:center;padding:8px;border-radius:18px;background:rgba(255,255,255,.92);border:1px solid var(--line);box-shadow:0 14px 34px rgba(103,84,188,.09);max-width:620px}
.blog-search input[type=search]{flex:1;min-width:0;border:0;background:transparent;padding:11px 14px;color:var(--ink);font-size:.96rem;outline:0}
.blog-search input[type=search]::placeholder{color:#9791ac}
.blog-search button{border:0;padding:11px 20px;flex:none;background:var(--grad-2);color:#fff;border-radius:13px;font-weight:700;box-shadow:0 8px 18px rgba(108,92,231,.2);transition:transform .2s,box-shadow .2s}
.blog-search button:hover{transform:translateY(-1px);box-shadow:0 10px 24px rgba(108,92,231,.28)}
.hero-search-label{font-size:.8rem;font-weight:700;color:var(--mut);letter-spacing:.04em;text-transform:uppercase;margin:20px 0 8px}

/* Filters */
.filters-card{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 24px;padding:12px 14px;border-radius:20px;background:rgba(255,255,255,.74);border:1px solid var(--line);box-shadow:0 12px 30px rgba(103,84,188,.06)}
.filters{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.fl{padding:9px 16px;border:1px solid var(--line);background:#fff;color:#5a5377;font-size:.86rem;font-weight:600;border-radius:999px}
.fl:hover{border-color:#d6ccff;color:var(--lav-deep);background:var(--lav-soft);transform:translateY(-1px)}
.fl.on{background:var(--grad-2);border-color:transparent;color:#fff!important;box-shadow:0 8px 20px rgba(108,92,231,.24)}
.agent-link{font-size:.8rem;color:var(--mut);font-weight:600;padding:8px 12px;border-radius:999px;border:1px dashed #d8d1ec;transition:.2s}
.agent-link:hover{color:var(--lav-deep);border-color:var(--lav);background:var(--lav-soft)}
.search-note{margin:-8px 0 22px;padding:12px 16px;border-radius:14px;background:var(--blue-soft);border:1px solid #d8ecfa;color:#3c6685;font-size:.9rem}
.search-note a{color:var(--lav-deep);font-weight:700;text-decoration:underline;text-underline-offset:2px}

/* Spotlight: latest + popular */
.spotlight{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(280px,.85fr);gap:22px;margin-bottom:30px}
.latest{position:relative;display:grid;grid-template-columns:minmax(220px,.95fr) minmax(0,1.05fr);overflow:hidden;border-radius:28px;background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow);min-height:312px;transition:transform .25s,box-shadow .25s}
.latest:hover{transform:translateY(-4px);box-shadow:var(--shadow-hover)}
.latest-th{position:relative;min-height:230px;background:var(--grad-soft);overflow:hidden}
.latest-th img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .6s ease}
.latest:hover .latest-th img{transform:scale(1.045)}
.latest-badge{position:absolute;top:16px;left:16px;z-index:1;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.9);backdrop-filter:blur(8px);font-size:.7rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--lav-deep);box-shadow:0 6px 18px rgba(103,84,188,.15)}
.latest-in{padding:26px 26px 24px;display:flex;flex-direction:column;gap:11px;justify-content:center}
.latest-meta{display:flex;align-items:center;flex-wrap:wrap;gap:8px;color:var(--mut);font-size:.78rem}
.latest .cat-badge{display:inline-flex;padding:5px 11px;border-radius:999px;background:var(--lav-soft);color:var(--lav-deep);font-weight:700;font-size:.72rem}
.latest h2{font-family:var(--font-head);font-size:clamp(1.28rem,2.2vw,1.72rem);line-height:1.25;letter-spacing:-.03em;color:var(--ink)}
.latest p{color:var(--mut);font-size:.93rem;line-height:1.68;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.latest .read{display:inline-flex;align-items:center;gap:7px;color:var(--lav-deep);font-weight:700;font-size:.88rem;margin-top:4px}
.latest .read b{transition:transform .2s}
.latest:hover .read b{transform:translateX(4px)}
.popular{padding:22px;border-radius:28px;background:linear-gradient(155deg,#fff 0%,#fbf8ff 55%,#fff5fb 100%);border:1px solid var(--line);box-shadow:var(--shadow);display:flex;flex-direction:column}
.popular-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:13px}
.popular-head h2{font-family:var(--font-head);font-size:1.05rem;letter-spacing:-.02em;color:var(--ink)}
.popular-head span{font-size:.72rem;font-weight:700;color:#ad6e93;background:var(--pink-soft);padding:4px 9px;border-radius:999px}
.popular-list{display:flex;flex-direction:column;gap:10px;flex:1}
.pop-card{display:grid;grid-template-columns:38px minmax(0,1fr);gap:11px;align-items:start;padding:8px;border-radius:15px;transition:background .2s,transform .2s}
.pop-card:hover{background:rgba(255,255,255,.9);transform:translateX(3px)}
.pop-card .num{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:var(--grad-soft);border:1px solid #e6defa;color:var(--lav-deep);font-family:var(--font-head);font-weight:800;font-size:.82rem}
.pop-card b{display:block;font-size:.86rem;line-height:1.42;color:var(--ink);margin-bottom:3px}
.pop-card small{color:var(--mut);font-size:.74rem}
.popular-empty{font-size:.86rem;color:var(--mut);padding:8px 2px}

/* Section heading */
.section-head{display:flex;align-items:end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:0 0 18px}
.section-head h2{font-family:var(--font-head);font-size:clamp(1.45rem,2.6vw,2rem);letter-spacing:-.035em;color:var(--ink)}
.section-head h2 span{color:var(--lav-deep)}
.section-head p{color:var(--mut);font-size:.9rem;margin-top:4px}

/* Grid & cards */
.bgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
.post{display:flex;flex-direction:column;overflow:hidden;border-radius:25px;background:rgba(255,255,255,.94);border:1px solid var(--line);box-shadow:0 14px 40px rgba(103,84,188,.075);transition:transform .28s cubic-bezier(.2,.7,.2,1),box-shadow .28s,border-color .28s;min-width:0}
.post:hover{transform:translateY(-7px);box-shadow:var(--shadow-hover);border-color:#ddd3fb}
.post .th{position:relative;aspect-ratio:16/9;background:var(--grad-soft);overflow:hidden}
.post .th img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s ease}
.post:hover .th img{transform:scale(1.055)}
.post .in{padding:20px 20px 18px;display:flex;flex-direction:column;gap:10px;flex:1}
.meta-row{display:flex;align-items:center;flex-wrap:wrap;gap:7px;color:var(--mut);font-size:.76rem;line-height:1.4}
.meta-row .sep{color:#bdb6d2}
.cat-badge{display:inline-flex;align-items:center;padding:5px 11px;border-radius:999px;background:var(--lav-soft);color:var(--lav-deep);font-weight:800;font-size:.7rem;letter-spacing:.02em}
.post:nth-child(3n+2) .cat-badge{background:var(--blue-soft);color:#367aa8}
.post:nth-child(3n) .cat-badge{background:var(--pink-soft);color:#b45d8b}
.post h3{font-family:var(--font-head);font-size:1.08rem;line-height:1.38;letter-spacing:-.025em;color:var(--ink);transition:color .2s}
.post:hover h3{color:var(--lav-deep)}
.post p{color:var(--mut);font-size:.9rem;line-height:1.68;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.post .ft{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:9px;color:var(--lav-deep);font-size:.86rem;font-weight:700}
.post .ft b{display:grid;place-items:center;width:29px;height:29px;border-radius:50%;background:var(--lav-soft);transition:transform .2s,background .2s,color .2s}
.post:hover .ft b{transform:translateX(4px);background:var(--grad-2);color:#fff}
.post .byline{color:var(--mut);font-weight:500}
.empty{grid-column:1/-1;text-align:center;padding:46px 24px;border-radius:24px;background:rgba(255,255,255,.8);border:1px dashed #d9d1ed;color:var(--mut);font-size:.96rem}
.empty a{color:var(--lav-deep);font-weight:700;text-decoration:underline;text-underline-offset:2px}

/* Pagination */
.pagination{display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;margin:34px 0 8px}
.page-btn{min-width:42px;height:42px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;border-radius:14px;border:1px solid var(--line);background:#fff;color:#5c557a;font-weight:700;font-size:.9rem;box-shadow:0 6px 16px rgba(103,84,188,.05);transition:transform .2s,background .2s,color .2s}
.page-btn:hover{border-color:#d6ccff;color:var(--lav-deep);transform:translateY(-2px)}
.page-btn.on{background:var(--grad-2);border-color:transparent;color:#fff;box-shadow:0 10px 22px rgba(108,92,231,.25)}

.notfound{text-align:center;padding:80px 24px;max-width:660px;margin:0 auto;background:rgba(255,255,255,.82);border:1px solid var(--line);border-radius:30px;box-shadow:var(--shadow)}
.notfound h1{font-family:var(--font-head);font-size:clamp(1.8rem,4vw,2.6rem);color:var(--ink);margin-bottom:10px;letter-spacing:-.04em}
.notfound p{color:var(--mut);margin-bottom:20px}
.backlink{padding:11px 20px;background:var(--grad-2);color:#fff!important;box-shadow:0 10px 24px rgba(108,92,231,.22);font-size:.9rem}
.backlink:hover{transform:translateY(-2px)}

@keyframes floaty{0%,100%{transform:translateY(0) rotate(var(--rot,0deg))}50%{transform:translateY(-10px) rotate(var(--rot,0deg))}}
@media(max-width:1020px){
  .hero-grid{grid-template-columns:1fr}
  .hero-art{display:none}
  .spotlight{grid-template-columns:1fr}
  .bgrid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:720px){
  .hero{border-radius:26px;padding:26px 20px}
  .hero h1{font-size:clamp(2rem,9vw,2.8rem)}
  .hero-stats{gap:8px}
  .hero-stat{padding:7px 11px;font-size:.76rem}
  .latest{grid-template-columns:1fr;min-height:0}
  .latest-th{min-height:200px;aspect-ratio:16/9}
  .latest-in{padding:20px}
  .popular{padding:18px}
  .filters-card{padding:10px}
  .filter-links{display:flex;gap:7px;overflow-x:auto;width:100%;padding-bottom:2px;scrollbar-width:none}
  .filter-links::-webkit-scrollbar{display:none}
  .fl{white-space:nowrap;padding:8px 14px;font-size:.82rem}
  .agent-link{margin-left:auto}
  .blog-search{padding:6px;border-radius:16px}
  .blog-search button{padding:10px 15px;border-radius:11px}
  .post{border-radius:22px}
  .post .in{padding:17px}
  .post h3{font-size:1.03rem}
  .section-head{align-items:start}
}
@media(max-width:520px){
  .bgrid{grid-template-columns:1fr;gap:18px}
  .hero-stats .hero-stat:nth-child(4){display:none}
  .post .th{aspect-ratio:16/8.7}
  .search-note{font-size:.84rem}
}
@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}
}
`;

const POST_STYLE = BASE_STYLE + `
/* Article hero */
.breadcrumb{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:.82rem;color:var(--mut);margin-bottom:22px}
.breadcrumb a{font-weight:600;color:#5b5479;transition:color .2s}
.breadcrumb a:hover{color:var(--lav-deep)}
.breadcrumb span{color:#b1aac6}
.breadcrumb span:last-child{color:#746d90;max-width:min(70vw,560px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.post-header{max-width:900px;margin:0 auto 26px;text-align:center;padding:8px 0 2px}
.post-header .cat{display:inline-flex;align-items:center;padding:7px 15px;border-radius:999px;background:var(--lav-soft);border:1px solid #e3dbff;color:var(--lav-deep);font-size:.76rem;font-weight:800;letter-spacing:.07em;text-transform:uppercase}
.post-header h1{font-family:var(--font-head);font-size:clamp(2rem,4.8vw,3.45rem);line-height:1.12;letter-spacing:-.045em;color:var(--ink);margin:16px 0 16px;text-wrap:balance}
.post-meta{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:8px 10px;color:var(--mut);font-size:.84rem}
.post-meta span{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.78);border:1px solid var(--line)}
.post-cover{display:block;width:min(1080px,100%);aspect-ratio:1200/628;object-fit:cover;border-radius:30px;margin:0 auto 30px;background:var(--grad-soft);border:1px solid rgba(233,228,247,.95);box-shadow:var(--shadow)}

.article-layout{display:grid;grid-template-columns:minmax(0,1fr) 292px;grid-template-areas:"main aside";gap:28px;align-items:start;max-width:1120px;margin:0 auto}
.article-main{grid-area:main;min-width:0;background:rgba(255,255,255,.82);border:1px solid var(--line);border-radius:29px;padding:clamp(22px,4vw,46px);box-shadow:0 18px 50px rgba(103,84,188,.075)}
.article-aside{grid-area:aside;display:flex;flex-direction:column;gap:16px;position:sticky;top:94px}
.aside-note{padding:16px 18px;border-radius:20px;background:var(--grad-soft);border:1px solid #e9e1fb;color:#5e5779;font-size:.82rem;line-height:1.6}
.aside-note b{display:block;font-family:var(--font-head);font-size:.86rem;color:var(--ink);margin-bottom:3px}
.aside-note span{display:block}

/* TOC */
.toc{padding:20px;border-radius:22px;background:linear-gradient(160deg,#fff 0%,#fbf8ff 100%);border:1px solid var(--line);box-shadow:0 14px 36px rgba(103,84,188,.075)}
.toc h4{font-family:var(--font-head);font-size:.92rem;letter-spacing:-.01em;color:var(--ink);display:flex;align-items:center;gap:8px;margin-bottom:11px}
.toc h4::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--grad-2);box-shadow:0 0 0 4px rgba(139,124,246,.13)}
.toc ul{list-style:none;display:flex;flex-direction:column;gap:2px;max-height:min(52vh,430px);overflow:auto;padding-right:4px}
.toc a{display:block;padding:7px 9px;border-radius:10px;color:#5f587a;font-size:.82rem;line-height:1.42;border-left:2px solid transparent;transition:background .2s,color .2s,border-color .2s}
.toc a:hover{background:var(--lav-soft);color:var(--lav-deep)}
.toc .toc-h3 a{padding-left:20px;font-size:.78rem;color:#7a7492}
.toc a.active{background:var(--lav-soft);color:var(--lav-deep);border-left-color:var(--lav);font-weight:700}
.toc::-webkit-scrollbar,.toc ul::-webkit-scrollbar{width:5px}
.toc ul::-webkit-scrollbar-thumb{background:#ded6f2;border-radius:99px}

/* Share */
.share-box{display:flex;align-items:center;flex-wrap:wrap;gap:9px;padding:16px;border-radius:22px;background:rgba(255,255,255,.86);border:1px solid var(--line);box-shadow:0 12px 32px rgba(103,84,188,.065)}
.share-label{font-size:.78rem;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--mut);width:100%}
.share-btn{width:39px;height:39px;border-radius:13px;display:grid;place-items:center;background:var(--soft);border:1px solid var(--line);color:#5d567c;transition:transform .2s,background .2s,color .2s,box-shadow .2s}
.share-btn svg{width:17px;height:17px}
.share-btn:hover{transform:translateY(-2px);background:var(--grad-2);color:#fff;border-color:transparent;box-shadow:0 10px 20px rgba(108,92,231,.22)}
.share-box .share-btn:first-of-type:hover{background:#25D366;box-shadow:0 10px 20px rgba(37,211,102,.25)}
.share-box .share-btn:nth-of-type(2):hover{background:#0A66C2;box-shadow:0 10px 20px rgba(10,102,194,.25)}

/* Article content */
.post-content{font-size:1.08rem;line-height:1.86;color:#393351}
.post-content>*:first-child{margin-top:0}
.post-content p{margin:0 0 1.25em}
.post-content p:first-of-type{font-size:1.13rem;color:#342e4f;line-height:1.82}
.post-content h2{font-family:var(--font-head);font-size:clamp(1.42rem,2.6vw,1.9rem);line-height:1.28;letter-spacing:-.035em;color:var(--ink);margin:2.15em 0 .72em;padding-top:.15em;position:relative;scroll-margin-top:100px}
.post-content h2::before{content:"";display:inline-block;vertical-align:middle;width:8px;height:8px;margin-right:10px;border-radius:50%;background:var(--grad-2);box-shadow:0 0 0 5px rgba(139,124,246,.12)}
.post-content h3{font-family:var(--font-head);font-size:clamp(1.12rem,2vw,1.32rem);line-height:1.38;letter-spacing:-.02em;color:#2f2949;margin:1.65em 0 .55em;scroll-margin-top:100px}
.post-content strong{color:var(--ink);font-weight:700}
.post-content a{color:var(--lav-deep);font-weight:600;text-decoration:underline;text-decoration-color:rgba(108,92,231,.32);text-decoration-thickness:2px;text-underline-offset:3px;transition:text-decoration-color .2s,color .2s}
.post-content a:hover{color:#4c3fd0;text-decoration-color:currentColor}
.post-content ul,.post-content ol{margin:0 0 1.3em;padding-left:1.35em;display:flex;flex-direction:column;gap:.48em}
.post-content li{padding-left:.2em}
.post-content li::marker{color:var(--lav);font-weight:700}
.post-content blockquote{margin:1.6em 0;padding:20px 23px;border-radius:20px;background:var(--grad-soft);border:1px solid #e8e0fb;border-left:4px solid var(--lav);color:#494166;font-style:italic}
.post-content blockquote p:last-child{margin-bottom:0}
.post-content img{border-radius:18px;margin:1.4em 0;box-shadow:0 14px 36px rgba(103,84,188,.12)}
.post-content code{background:var(--lav-soft);color:#5d4bd1;padding:2px 6px;border-radius:6px;font-size:.9em}
.post-content pre{background:#252040;color:#f4f0ff;padding:18px;border-radius:16px;overflow:auto;margin:1.4em 0;font-size:.88rem;line-height:1.65}
.post-content pre code{background:transparent;color:inherit;padding:0}
.post-content figure{margin:1.5em 0}
.post-content figcaption{font-size:.8rem;color:var(--mut);text-align:center;margin-top:8px}
.post-content hr{border:0;height:1px;background:var(--line);margin:2em 0}
.post-content table{width:100%;border-collapse:collapse;margin:1.4em 0;font-size:.92rem;display:block;overflow-x:auto}
.post-content th,.post-content td{border:1px solid var(--line);padding:10px 12px;text-align:left}
.post-content th{background:var(--soft);color:var(--ink);font-weight:700}
.about-naina{margin:28px 0!important;padding:24px!important;border:1px solid var(--line)!important;border-radius:22px!important;background:linear-gradient(155deg,#fff,#fbf8ff 60%,#fff5fb)!important;box-shadow:0 12px 34px rgba(103,84,188,.07)}
.about-naina img{width:100%;max-width:440px;height:auto;border-radius:18px;display:block;margin:0 auto 20px;box-shadow:0 12px 30px rgba(103,84,188,.14)}
.about-naina h2{margin-top:0!important;font-size:1.35rem!important}
.about-naina p{font-size:.96rem;margin-bottom:.8em;color:var(--mut)}

/* FAQ */
.faq{margin:30px 0 0;padding-top:4px}
.faq h2,.post-refs h2{font-family:var(--font-head);font-size:clamp(1.3rem,2.3vw,1.65rem);letter-spacing:-.03em;color:var(--ink);margin-bottom:15px}
.faq h2{display:flex;align-items:center;gap:9px}
.faq h2::before{content:"?";width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:var(--pink-soft);color:#b45d8b;font-size:.9rem;font-weight:800}
.faq-item{border:1px solid var(--line);border-radius:16px;background:rgba(255,255,255,.78);margin-bottom:10px;overflow:hidden;transition:border-color .2s,box-shadow .2s}
.faq-item.open{border-color:#d9ceff;box-shadow:0 10px 26px rgba(103,84,188,.08);background:#fff}
.faq-q{width:100%;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 17px;border:0;background:transparent;color:var(--ink);text-align:left;font-weight:700;font-size:.96rem;line-height:1.45}
.faq-q::after{content:"+";flex:none;width:26px;height:26px;border-radius:9px;display:grid;place-items:center;background:var(--lav-soft);color:var(--lav-deep);font-size:1.1rem;transition:transform .25s,background .25s,color .25s}
.faq-item.open .faq-q::after{content:"–";background:var(--grad-2);color:#fff}
.faq-a{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s ease}
.faq-item.open .faq-a{grid-template-rows:1fr}
.faq-a-inner{overflow:hidden;padding:0 17px;color:var(--mut);font-size:.93rem;line-height:1.72}
.faq-item.open .faq-a-inner{padding-bottom:16px}

/* References */
.post-refs{margin-top:28px;padding:22px 24px;border-radius:20px;background:var(--blue-soft);border:1px solid #d8eaf8}
.post-refs h2{margin-bottom:10px;font-size:1.2rem}
.post-refs ul{list-style:none;display:flex;flex-direction:column;gap:8px}
.post-refs li{font-size:.87rem;color:#53607a;line-height:1.55;padding-left:15px;position:relative}
.post-refs li::before{content:"";position:absolute;left:0;top:.62em;width:5px;height:5px;border-radius:50%;background:var(--blue-deep)}
.post-refs a{color:#2f6f9d;font-weight:600;text-decoration:underline;text-underline-offset:2px}
.post-refs a:hover{color:var(--lav-deep)}

/* Tags */
.post-tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:24px}
.post-tags span{display:inline-flex;padding:7px 12px;border-radius:999px;background:var(--soft);border:1px solid var(--line);color:#5f587a;font-size:.78rem;font-weight:600}

/* Author / CTA / pager */
.author-box{display:flex;gap:16px;align-items:flex-start;margin-top:28px;padding:22px;border-radius:22px;background:linear-gradient(150deg,#fff 0%,#f9f6ff 55%,#fff4fa 100%);border:1px solid var(--line);box-shadow:0 12px 34px rgba(103,84,188,.07)}
.author-avatar{width:72px;height:72px;border-radius:50%;object-fit:cover;object-position:60% 20%;flex:none;border:3px solid #fff;box-shadow:0 8px 22px rgba(103,84,188,.2);background:var(--lav-soft)}
.author-info{min-width:0}
.author-info h4{font-family:var(--font-head);font-size:1.04rem;color:var(--ink);letter-spacing:-.02em;margin-bottom:5px}
.author-info p{font-size:.88rem;color:var(--mut);line-height:1.67}
.author-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:11px}
.author-links a{padding:5px 11px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:.76rem;font-weight:700;color:var(--lav-deep);transition:transform .2s,border-color .2s}
.author-links a:hover{transform:translateY(-2px);border-color:#d4c9ff}
.cta-box{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-top:24px;padding:20px 22px;border-radius:22px;background:linear-gradient(120deg,#6c5ce7,#5aaee8 58%,#e88fbc);color:#fff;box-shadow:0 16px 38px rgba(108,92,231,.24)}
.cta-box b{font-family:var(--font-head);font-size:1rem;letter-spacing:-.01em}
.cta-box a{padding:9px 15px;border-radius:999px;background:#fff;color:#4c3fd0;font-weight:800;font-size:.84rem;transition:transform .2s,box-shadow .2s}
.cta-box a:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(30,20,80,.18)}
.pager{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:24px}
.pager a{display:flex;flex-direction:column;gap:4px;padding:17px 19px;border-radius:19px;background:#fff;border:1px solid var(--line);box-shadow:0 10px 26px rgba(103,84,188,.055);transition:transform .2s,border-color .2s,box-shadow .2s}
.pager a:hover{transform:translateY(-3px);border-color:#d8ceff;box-shadow:0 14px 32px rgba(103,84,188,.11)}
.pager a small{font-size:.72rem;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--lav-deep)}
.pager a b{font-family:var(--font-head);font-size:.9rem;line-height:1.42;color:var(--ink);font-weight:600}
.pager .pr{text-align:right}

/* Related */
.related{margin-top:34px;padding-top:6px}
.related h3{font-family:var(--font-head);font-size:clamp(1.35rem,2.5vw,1.7rem);letter-spacing:-.03em;color:var(--ink);margin-bottom:16px}
.related-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.related-card{display:flex;flex-direction:column;overflow:hidden;border-radius:20px;background:#fff;border:1px solid var(--line);box-shadow:0 10px 28px rgba(103,84,188,.065);transition:transform .24s,box-shadow .24s,border-color .24s;min-width:0}
.related-card:hover{transform:translateY(-5px);box-shadow:var(--shadow-hover);border-color:#d9ceff}
.rc-th{aspect-ratio:16/9;overflow:hidden;background:var(--grad-soft)}
.rc-th img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s}
.related-card:hover .rc-th img{transform:scale(1.05)}
.rc-in{padding:15px 16px 17px;display:flex;flex-direction:column;gap:6px}
.rc-cat{font-size:.68rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--lav-deep)}
.rc-in h4{font-family:var(--font-head);font-size:.94rem;line-height:1.4;letter-spacing:-.015em;color:var(--ink)}
.rc-meta{font-size:.74rem;color:var(--mut);margin-top:2px}

/* Toast */
.copy-toast{position:fixed;bottom:24px;right:24px;z-index:100;padding:12px 18px;border-radius:14px;background:var(--ink);color:#fff;font-size:.86rem;font-weight:600;box-shadow:0 18px 40px rgba(37,32,64,.28);animation:toastIn .25s ease}
@keyframes toastIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

@media(max-width:1000px){
  .article-layout{grid-template-columns:1fr;grid-template-areas:"aside" "main";gap:18px}
  .article-aside{position:static;top:auto;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr);align-items:start}
  .toc ul{max-height:210px}
  .share-box{flex-direction:column;align-items:flex-start}
}
@media(max-width:700px){
  .breadcrumb{font-size:.76rem;gap:6px;margin-bottom:16px}
  .post-cover{border-radius:22px;margin-bottom:20px}
  .article-main{padding:20px 18px;border-radius:24px}
  .article-aside{grid-template-columns:1fr}
  .share-box{flex-direction:row;align-items:center;padding:14px}
  .share-label{width:auto;margin-right:auto}
  .post-content{font-size:1.01rem;line-height:1.8}
  .post-content p:first-of-type{font-size:1.05rem}
  .post-content h2{margin-top:1.8em}
  .author-box{flex-direction:column;align-items:center;text-align:center}
  .author-links{justify-content:center}
  .pager{grid-template-columns:1fr}
  .pager .pr{text-align:left}
  .faq-q{font-size:.9rem;padding:13px 14px}
  .post-refs,.cta-box{padding:18px}
  .copy-toast{left:16px;right:16px;bottom:16px;text-align:center}
}
@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}
}
`;

module.exports = { POST_STYLE, INDEX_STYLE };
