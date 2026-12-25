/* ================= Catálogo para clientes (archivo HTML con carrito, se comparte por WhatsApp) ================= */
const CAT_CSS = String.raw`.ofh{background:linear-gradient(135deg,#B91C1C,#EA580C 60%,#F59E0B)!important;color:#fff}.ofh small{color:#FFE4D6!important;font-weight:700}.ofh h1{color:#fff!important}.ofe{margin:0;color:#FFE4D6!important;font-weight:600}.ofk{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.ofk>div{flex:1 1 90px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.25);border-radius:14px;padding:8px 10px;display:flex;flex-direction:column}.ofk b{font-size:20px;color:#fff}.ofk span{font-size:11.5px;color:#FFE4D6}.ofk .urg{background:#fff}.ofk .urg b{color:#B91C1C}.ofk .urg span{color:#9A3412}

*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}[hidden]{display:none!important}
:root{--bg:#F3F5F9;--surface:#fff;--fg:#0E1726;--muted:#5B6678;--line:#E1E6EF;--accent:#1F5EDB;--accent-fg:#fff;--brand:#0E1B33;--ok:#13804B;--ok-bg:#DDF6E8;--of:#C2410C;--of-bg:#FFF0E0;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#0B1220;--surface:#131C2E;--fg:#E8EDF6;--muted:#97A3B8;--line:#23304A;--accent:#5B8CFF;--accent-fg:#081022;--brand:#081022;--ok:#2BC874;--ok-bg:#0F3324;--of:#FF9B52;--of-bg:#3A1F0B;color-scheme:dark}}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Inter,Arial,sans-serif;padding-bottom:96px}
.top{background:var(--brand);color:#fff;padding:18px max(16px,env(safe-area-inset-left)) 16px}
.top small{display:block;opacity:.7;font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.top h1{margin:2px 0 4px;font-size:22px;line-height:1.15;letter-spacing:-.01em}
.top p{margin:0;font-size:13px;opacity:.85}
.saludo{margin:10px 0 0;padding:10px 12px;background:rgba(255,255,255,.08);border-radius:12px;font-size:13px}
.bar{position:sticky;top:0;z-index:5;background:var(--bg);padding:10px max(16px,env(safe-area-inset-left)) 8px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:8px}
.bar input{width:100%;font:inherit;padding:11px 14px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--fg)}
.chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}
.chip{flex:none;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:999px;padding:6px 12px;font:600 13px inherit;font-family:inherit}
.chip[aria-pressed=true]{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;padding:12px max(16px,env(safe-area-inset-left))}
.gt{grid-column:1/-1;margin:10px 0 0;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);border-bottom:1px solid var(--line);padding-bottom:6px}
.gt:first-child{margin-top:0}
.gf{grid-column:1/-1;margin:2px 0 -2px;font-size:12px;font-weight:700;color:var(--accent)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;min-width:0;position:relative}
.ph{aspect-ratio:1;background:#fff;display:grid;place-items:center;position:relative}
.ph img{width:100%;height:100%;object-fit:contain;padding:8px}
.ph .sin{color:#98A2B3;font-size:12px}
.card.ag{background:color-mix(in srgb,#000 4%,var(--surface));border-style:dashed}.card.ag .ph{background:#e9e9e9}.card.ag .ph img{filter:grayscale(1) contrast(.85);opacity:.6}.card.ag .ph .sin{color:#999}.card.ag .d,.card.ag .pr b{color:var(--muted)!important}.card.ag .pr,.card.ag .seg{opacity:.65}.card.ag .add{background:var(--line);color:var(--fg)}.cinta{position:absolute;left:-8%;right:-8%;top:50%;transform:translateY(-50%) rotate(-12deg);background:rgba(70,70,70,.88);color:#fff;font:900 12px inherit;font-family:inherit;letter-spacing:.12em;text-transform:uppercase;text-align:center;padding:6px 0;box-shadow:0 3px 10px rgba(0,0,0,.4)}.trx.ago{background:#ECECEC;color:#3d3d3d}@media (prefers-color-scheme:dark){.card.ag{background:color-mix(in srgb,#000 20%,var(--surface))}.card.ag .ph{background:#3a3a3a}.trx.ago{background:#262626;color:#cfcfcf}}
.trn{position:absolute;left:0;right:0;bottom:0;background:rgba(29,78,216,.92);color:#fff;font:700 11px inherit;font-family:inherit;text-align:center;padding:5px 4px;letter-spacing:.02em}
.trx{margin-top:6px;padding:6px 8px;border-radius:8px;background:#E8EFFE;color:#1D4ED8;font-size:12px;font-weight:600;line-height:1.3}
@media (prefers-color-scheme:dark){.trx{background:#16264d;color:#a9c1ff}}
.badge{position:absolute;top:8px;left:8px;background:var(--of);color:#fff;font:700 11px inherit;font-family:inherit;padding:3px 7px;border-radius:7px}
.info{padding:10px 10px 12px;display:flex;flex-direction:column;gap:4px;flex:1}
.d{font-weight:650;font-size:13.5px;line-height:1.25;overflow-wrap:break-word}
.sku{color:var(--muted);font-size:11px}
.pm{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;background:#FFF1E6;color:#B5410B;font-size:11px;font-weight:700}
.pr{margin-top:auto;display:flex;flex-direction:column;gap:1px}
.pr b{font-size:17px;font-variant-numeric:tabular-nums}
.pr s{color:var(--muted);font-size:12px}
.pr span{color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
.seg{display:flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;margin-top:6px}
.seg button{flex:1;border:0;background:transparent;color:var(--muted);font:600 12px inherit;font-family:inherit;padding:6px 4px}
.seg button[aria-pressed=true]{background:var(--fg);color:var(--bg)}
.step{display:flex;align-items:center;justify-content:space-between;margin-top:8px;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.step button{width:42px;height:38px;border:0;background:transparent;color:var(--accent);font:700 20px inherit;font-family:inherit}
.step b{font-variant-numeric:tabular-nums}
.add{margin-top:8px;border:0;border-radius:12px;background:var(--accent);color:var(--accent-fg);font:700 14px inherit;font-family:inherit;padding:10px}
.add:disabled{background:var(--line);color:var(--muted)}
.vacio{padding:40px 16px;text-align:center;color:var(--muted)}
.cart{position:fixed;left:0;right:0;bottom:0;z-index:10;padding:10px max(16px,env(safe-area-inset-left)) calc(10px + env(safe-area-inset-bottom));background:var(--surface);border-top:1px solid var(--line);box-shadow:0 -6px 20px rgba(0,0,0,.08)}
.cart button{width:100%;display:flex;justify-content:space-between;align-items:center;border:0;border-radius:14px;background:var(--accent);color:var(--accent-fg);font:700 15px inherit;font-family:inherit;padding:14px 16px}
.cart button:disabled{background:var(--line);color:var(--muted)}
.sheet{position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.45);display:flex;align-items:flex-end}
.sheet>div{background:var(--surface);width:100%;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px max(16px,env(safe-area-inset-left)) calc(18px + env(safe-area-inset-bottom))}
.sheet h2{margin:0 0 10px;font-size:19px}
.ln{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}
.ln img,.ln i{width:44px;height:44px;border-radius:10px;object-fit:contain;background:#fff;border:1px solid var(--line)}
.ln .t{font-size:13px;font-weight:600;line-height:1.25}.ln .m{font-size:12px;color:var(--muted)}
.ln .r{text-align:right;font-variant-numeric:tabular-nums;font-weight:700}
.mini{display:flex;gap:6px;align-items:center;margin-top:4px}.mini button{width:28px;height:28px;border:1px solid var(--line);border-radius:8px;background:transparent;color:var(--fg);font:700 15px inherit;font-family:inherit}
.tot{display:flex;justify-content:space-between;font-size:18px;font-weight:800;padding:12px 0 4px}
.nota{font-size:12px;color:var(--muted);margin:0 0 12px}
.fija{display:flex;flex-direction:column;gap:3px;padding:12px 14px;margin:6px 0 12px;border-radius:14px;background:#ECFDF3;border:1px solid #ABEFC6;color:#05603A;font-size:13px}.fija b{font-size:14px}.err{color:#B42318;font-size:12px;font-weight:600;margin:6px 0 12px;line-height:1.35}
label{display:block;font-size:12px;font-weight:700;color:var(--muted);margin:10px 0 4px;text-transform:uppercase;letter-spacing:.04em}
.in{width:100%;font:inherit;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--fg)}
.btns{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.btn{border:1px solid var(--line);background:transparent;color:var(--fg);border-radius:12px;padding:12px;font:700 15px inherit;font-family:inherit;text-align:center;text-decoration:none}
.btn.wa{background:#25D366;border-color:#25D366;color:#06301A}
.pie{padding:8px 16px 24px;text-align:center;color:var(--muted);font-size:12px}

/* 2.154 · Ofertas que se notan: chip con fuego, vitrina con cuenta regresiva y tarjetas de oferta */
.chip.chof{position:relative;border:0;color:#fff;background:linear-gradient(135deg,#DC2626,#EA580C 55%,#F59E0B);box-shadow:0 6px 16px -8px rgba(234,88,12,.9);padding-left:30px;font-weight:800}
.chip.chof::before{content:"";position:absolute;left:10px;top:50%;width:14px;height:14px;margin-top:-7px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fff'%3E%3Cpath d='M12 22c-4 0-7-2.8-7-6.6 0-4 3.3-5.9 4-10.4 2.7 1.5 4.5 3.9 4.8 6.5 1-.6 1.7-1.7 1.9-3.1C17.6 10.2 19 12.7 19 15.4 19 19.2 16 22 12 22z'/%3E%3C/svg%3E") center/contain no-repeat}
.chip.chof .n{display:inline-block;min-width:20px;margin-left:6px;padding:0 6px;border-radius:999px;background:rgba(255,255,255,.25);font-variant-numeric:tabular-nums}
.chip.chof[aria-pressed=true]{background:linear-gradient(135deg,#991B1B,#C2410C);box-shadow:inset 0 0 0 2px #fff,0 6px 16px -8px rgba(234,88,12,.9)}
.chip.chof::after{content:"";position:absolute;right:-2px;top:-2px;width:9px;height:9px;border-radius:50%;background:#FDE047;box-shadow:0 0 0 0 rgba(253,224,71,.8);animation:chpulse 1.8s infinite}
@keyframes chpulse{70%{box-shadow:0 0 0 8px rgba(253,224,71,0)}100%{box-shadow:0 0 0 0 rgba(253,224,71,0)}}
.vit{grid-column:1/-1;margin:-12px calc(-1*max(16px,env(safe-area-inset-left))) 6px;padding:16px max(16px,env(safe-area-inset-left)) 18px;background:linear-gradient(160deg,#7F1D1D 0%,#C2410C 55%,#F59E0B 130%);color:#fff;position:relative;overflow:hidden}
.vit::before{content:"";position:absolute;right:-60px;top:-80px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.18),transparent 65%)}
.vit-h{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;position:relative}
.vit-h small{display:block;font:800 11px inherit;font-family:inherit;letter-spacing:.12em;text-transform:uppercase;color:#FED7AA}
.vit-h h2{margin:2px 0 0;font-size:21px;line-height:1.1;letter-spacing:-.01em}
.cnt{flex:none;text-align:center;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.25);border-radius:12px;padding:5px 10px;line-height:1.05}
.cnt b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.cnt span{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#FED7AA}
.cnt.urg{background:#FDE047;color:#7C2D12;border-color:#FDE047}.cnt.urg span{color:#7C2D12}
.vit-l{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin:14px calc(-1*max(16px,env(safe-area-inset-left))) 0;padding:2px max(16px,env(safe-area-inset-left)) 6px;scrollbar-width:none}.vit-l::-webkit-scrollbar{display:none}
.vc{flex:0 0 150px;scroll-snap-align:start;background:#fff;color:#0E1726;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 14px 26px -16px rgba(0,0,0,.6);position:relative}
.vc .ph{aspect-ratio:1.1}
.vc .pct{position:absolute;top:8px;left:8px;background:#DC2626;color:#fff;font:900 15px inherit;font-family:inherit;padding:4px 8px;border-radius:9px;transform:rotate(-4deg);box-shadow:0 4px 10px -4px rgba(0,0,0,.5)}
.vc .pct.esp{background:#7C3AED;font-size:11px;transform:none}
.vc .in2{padding:8px 10px 10px;display:flex;flex-direction:column;gap:3px;flex:1}
.vc .d{font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.vc .np{color:#C2410C;font-size:19px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.vc .an{color:#6B7280;font-size:11.5px}.an s{color:inherit}.card.of .pr .an{order:-1;font-size:12.5px;color:var(--muted)}
.ah{display:inline-block;align-self:flex-start;margin-top:2px;padding:2px 7px;border-radius:999px;background:#DCFCE7;color:#166534;font-size:11px;font-weight:800}
.vc .add,.vc .step{margin-top:auto}
.vc .add{background:#C2410C;color:#fff;padding:8px;font-size:13px}
.vit-ver{position:relative;margin-top:12px;width:100%;border:0;border-radius:12px;padding:11px;background:rgba(255,255,255,.16);color:#fff;font:800 14px inherit;font-family:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}
.card.of{border:2px solid #F97316;box-shadow:0 10px 24px -16px rgba(234,88,12,.9)}
.card.of .ph::after{content:"OFERTA";position:absolute;top:14px;right:-30px;width:110px;transform:rotate(45deg);background:#DC2626;color:#fff;text-align:center;font:900 10px inherit;font-family:inherit;letter-spacing:.12em;padding:3px 0;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.card.of .badge{font-size:15px;font-weight:900;padding:5px 9px;border-radius:10px;background:linear-gradient(135deg,#DC2626,#EA580C);transform:rotate(-4deg);box-shadow:0 6px 12px -6px rgba(220,38,38,.9)}
.card.of .pr b{color:#C2410C;font-size:20px;font-weight:900}
.card.of .pr s{order:-1;font-size:12.5px}
.card.of .add{background:#C2410C}
.card.of .pm{background:linear-gradient(135deg,#FEF3C7,#FFEDD5);color:#9A3412;border:1px solid #FDBA74}
@media (prefers-color-scheme:dark){.vc{background:#131C2E;color:#E8EDF6}.vc s{color:#97A3B8}.vc .np,.card.of .pr b{color:#FF9B52}.ah{background:#0F3324;color:#7EE2A8}.card.of .pm{background:#3A1F0B;color:#FDBA74;border-color:#7C2D12}}
@media (prefers-reduced-motion:reduce){.chip.chof::after{animation:none}}

/* 2.156 · Visor de fotos: tocar la foto la amplía; pellizcar o doble toque para zoom; deslizar para el siguiente */
.card .ph img{cursor:zoom-in}
.ph .lupa{position:absolute;right:8px;bottom:8px;width:28px;height:28px;border-radius:50%;background:rgba(14,23,38,.55);display:grid;place-items:center;pointer-events:none}
.ph .lupa svg{width:15px;height:15px}
.card.of .ph .lupa{bottom:8px}
.vz{position:fixed;inset:0;z-index:40;background:#070B12;display:flex;flex-direction:column;color:#fff;touch-action:none;animation:vzin .18s ease-out}
@keyframes vzin{from{opacity:0}}
.vz-top{display:flex;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 14px 6px;font-size:13px;color:#B8C2D3}
.vz-x{width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font:400 26px/1 inherit;font-family:inherit}
.vz-st{flex:1;position:relative;overflow:hidden;display:grid;place-items:center}
.vz-st img{max-width:94vw;max-height:100%;width:94vw;height:auto;object-fit:contain;background:#fff;border-radius:18px;transform-origin:0 0;will-change:transform;user-select:none;-webkit-user-drag:none}
.vz-st .sin{color:#98A2B3}
.vz-nav{position:absolute;top:50%;margin-top:-24px;width:48px;height:48px;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font:700 22px inherit;font-family:inherit}
.vz-nav.a{left:8px}.vz-nav.s{right:8px}
@media (hover:none){.vz-nav{display:none}}
.vz-hint{position:absolute;bottom:10px;left:0;right:0;text-align:center;font-size:12px;color:#8C97AA;pointer-events:none;transition:opacity .4s}
.vz-in{padding:12px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.35))}
.vz-in .d{font-size:16px;font-weight:700;line-height:1.25;color:#fff}
.vz-in .sku{color:#8C97AA;font-size:12px;margin-top:2px}
.vz-pr{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;margin:8px 0 10px}
.vz-pr b{font-size:24px;font-variant-numeric:tabular-nums}.vz-pr .of{color:#FF9B52}
.vz-pr s{color:#8C97AA;font-size:13px}
.vz-pr .pct{background:#DC2626;color:#fff;font-weight:900;font-size:13px;padding:3px 8px;border-radius:8px}
.vz-in .add{width:100%;margin:0;padding:13px;font-size:15px}
.vz-in .step{margin:0;border-color:rgba(255,255,255,.25)}.vz-in .step button{color:#fff}.vz-in .step b{color:#fff}
@media (min-width:700px){.vc{flex-basis:180px}.grid{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}.sheet{align-items:center;justify-content:center}.sheet>div{max-width:520px;border-radius:20px}}

/* ===== Carrito 2.161 ===== */
.cart button{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;padding:10px 14px 10px 10px;text-align:left;min-height:60px;box-shadow:0 8px 24px color-mix(in srgb,var(--accent) 35%,transparent)}
.cart button:disabled{grid-template-columns:1fr;box-shadow:none;padding:14px 16px}
.cart button.pop{animation:vbPop .35s ease-out}
@keyframes vbPop{0%{transform:scale(1)}40%{transform:scale(1.03)}100%{transform:scale(1)}}
.vb-th{position:relative;display:flex;align-items:center;padding-right:6px}
.vb-th img,.vb-th i{width:38px;height:38px;border-radius:10px;object-fit:contain;background:#fff;border:2px solid var(--accent);margin-left:-14px;display:grid;place-items:center;font-style:normal;font-weight:800;color:#334;font-size:15px}
.vb-th>:first-child{margin-left:0}
.vb-n{position:absolute;top:-6px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#fff;color:var(--accent);font-size:12px;display:grid;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,.25)}
.vb-tx{display:flex;flex-direction:column;min-width:0}.vb-tx b{font-size:15.5px}.vb-tx small{font-size:12px;font-weight:600;opacity:.88;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vb-t{font-size:17px;font-weight:800;font-variant-numeric:tabular-nums;display:flex;align-items:center;gap:6px}.vb-t span{font-size:22px;opacity:.8}
.sheet.cxs{align-items:flex-end;animation:cxFade .18s ease-out}
.sheet.cxs>.cx{padding:0;display:flex;flex-direction:column;height:94vh;max-height:94vh;overflow:hidden;animation:cxUp .26s cubic-bezier(.2,.8,.2,1)}
@keyframes cxUp{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}@keyframes cxFade{from{background:transparent}}
@media (prefers-reduced-motion:reduce){.sheet.cxs>.cx,.sheet.cxs,.cart button.pop{animation:none}}
.cx-h{padding:8px 16px 10px;border-bottom:1px solid var(--line);background:var(--surface);position:relative}
.cx-grab{display:block;width:40px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 8px}
.cx-ht{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.cx-ht h2{margin:0;font-size:20px;letter-spacing:-.01em}.cx-ht small{display:block;color:var(--muted);font-size:12px;margin-top:2px}
.cx-cl{width:40px;height:40px;flex:none;border-radius:20px;border:0;background:var(--bg);color:var(--fg);display:grid;place-items:center;cursor:pointer}
.cx-st{list-style:none;margin:10px 0 0;padding:0;display:flex;gap:8px}
.cx-st li{flex:1;position:relative}.cx-st li::after{content:"";position:absolute;left:0;right:0;bottom:-10px;height:3px;border-radius:2px;background:var(--line)}
.cx-st li.on::after,.cx-st li.ok::after{background:var(--accent)}
.cx-st button{border:0;background:none;color:var(--muted);font:inherit;font-size:12.5px;font-weight:700;display:flex;align-items:center;gap:6px;padding:2px 0;cursor:pointer}
.cx-st li.on button,.cx-st li.ok button{color:var(--fg)}
.cx-st i{width:20px;height:20px;border-radius:10px;display:grid;place-items:center;font-style:normal;font-size:11px;background:var(--line);color:var(--muted)}
.cx-st li.on i,.cx-st li.ok i{background:var(--accent);color:var(--accent-fg)}
.cx-body{flex:1;overflow:auto;overscroll-behavior:contain;padding:14px 16px 18px;-webkit-overflow-scrolling:touch}
.cx-ah{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,#0F9F58,#13804B);color:#fff;margin-bottom:12px}
.cx-ah-i{width:34px;height:34px;flex:none;border-radius:17px;background:rgba(255,255,255,.2);display:grid;place-items:center;font-weight:900;font-size:17px}
.cx-ah b{display:block;font-size:15.5px}.cx-ah small{font-size:12px;opacity:.9}
.cx-av{padding:10px 12px;border-radius:12px;background:#EEF4FF;color:#1D3E8A;font-size:12.5px;line-height:1.4;margin-bottom:12px;border:1px solid #CFDDFB}
@media (prefers-color-scheme:dark){.cx-av{background:#14244A;color:#C7D7FF;border-color:#24396B}}
.cx-ls{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.cl{position:relative;display:grid;grid-template-columns:72px minmax(0,1fr);gap:12px;padding:12px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}
.cl.cl-ag{border-style:dashed}
.cl-ph{position:relative;width:72px;height:72px;border-radius:12px;background:#fff;border:1px solid var(--line);display:grid;place-items:center;overflow:hidden}
.cl-ph img{width:100%;height:100%;object-fit:contain}.cl-ph span{font-size:26px;font-weight:800;color:#9AA4B5}
.cl-n{position:absolute;right:4px;bottom:4px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:var(--fg);color:var(--surface);font-size:12px;display:grid;place-items:center}
.cl-in{min-width:0;padding-right:28px}
.cl-t{font-size:14px;font-weight:700;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cl-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;align-items:center}
.cl-sku{font-size:11px;color:var(--muted)}
.tg{font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:6px;letter-spacing:.01em}
.tg.of{background:var(--of-bg);color:var(--of)}.tg.pm{background:#FDF2D0;color:#7A4B00}.tg.tr{background:#E6EEFF;color:#1D4ED8}.tg.ag{background:#F1F3F7;color:#5B6678}
@media (prefers-color-scheme:dark){.tg.pm{background:#3A2C08;color:#FFD27A}.tg.tr{background:#14244A;color:#9DB8FF}.tg.ag{background:#23304A;color:#B6C0D3}}
.cl-pr{font-size:12.5px;color:var(--muted);margin-top:4px;font-variant-numeric:tabular-nums}.cl-pr b{color:var(--fg);font-size:13.5px}.cl-pr s{opacity:.8}
.cl-seg{display:inline-flex;margin-top:8px;border:1px solid var(--line);border-radius:10px;overflow:hidden}
.cl-seg button{border:0;background:transparent;color:var(--muted);font:inherit;font-size:12px;font-weight:700;padding:6px 10px;cursor:pointer}
.cl-seg button[aria-pressed="true"]{background:var(--fg);color:var(--surface)}
.cl-row{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:10px}
.qty{display:flex;align-items:center;border:1.5px solid var(--line);border-radius:12px;overflow:hidden;background:var(--bg)}
.qty button{width:44px;height:44px;border:0;background:transparent;color:var(--accent);font:800 22px inherit;font-family:inherit;display:grid;place-items:center;cursor:pointer}
.qty button:active{background:color-mix(in srgb,var(--accent) 14%,transparent)}
.qty .qn{width:46px;height:44px;border:0;border-left:1px solid var(--line);border-right:1px solid var(--line);background:var(--surface);color:var(--fg);text-align:center;font:800 17px inherit;font-family:inherit;font-variant-numeric:tabular-nums;padding:0}
.qty .qn:focus{outline:2px solid var(--accent);outline-offset:-2px}
.cl-sub{display:flex;flex-direction:column;align-items:flex-end;text-align:right;font-variant-numeric:tabular-nums}
.cl-sub b{font-size:17px}.cl-sub small{font-size:11.5px;color:var(--muted)}.cl-sub em{white-space:nowrap;font-style:normal;font-size:11.5px;font-weight:800;color:var(--ok)}
.cl-x{position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:16px;border:0;background:transparent;color:var(--muted);display:grid;place-items:center;cursor:pointer}
.cl-x:hover,.cl-x:active{background:var(--bg);color:#B42318}
.cx-undo{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;margin:0 0 12px;box-shadow:0 6px 18px rgba(0,0,0,.18);border-radius:12px;background:var(--fg);color:var(--surface);font-size:13px;animation:cxUp .2s ease-out}
.cx-undo span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-undo button{flex:none;border:0;background:transparent;color:#7FB2FF;font:inherit;font-weight:800;font-size:14px;padding:6px 4px;cursor:pointer}
.cx-vacio{display:grid;justify-items:center;gap:10px;padding:40px 10px;color:var(--muted);text-align:center}.cx-vacio svg{width:44px;height:44px}.cx-vacio b{color:var(--fg);font-size:16px}
.cx-sg{margin-top:18px}.cx-sg h3,.cx-res h3,.cx-como h3{margin:0 0 8px;font-size:14px}
.cx-sgl{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 6px;margin:0 -16px;padding-left:16px;padding-right:16px;scrollbar-width:none}
.cx-sgl::-webkit-scrollbar{display:none}
.sg{flex:0 0 136px;scroll-snap-align:start;border:1px solid var(--line);border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:4px;background:var(--surface)}
.sg-ph{position:relative;height:84px;border-radius:10px;background:#fff;display:grid;place-items:center;overflow:hidden}.sg-ph img{width:100%;height:100%;object-fit:contain}
.sg-ph span{position:absolute;top:4px;left:4px;font-size:10px;font-weight:800;background:var(--of);color:#fff;padding:2px 6px;border-radius:6px}
.sg-t{font-size:12px;font-weight:600;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.5em}
.sg-p{font-size:12px;color:var(--muted)}.sg-p b{color:var(--of);font-size:14px}
.sg button{margin-top:auto;height:36px;border-radius:10px;border:1.5px solid var(--accent);background:transparent;color:var(--accent);font:inherit;font-weight:800;font-size:13px;cursor:pointer}
.cx-res{margin-top:18px;padding:14px;border-radius:16px;background:var(--bg);font-variant-numeric:tabular-nums}
.cx-res>div{display:flex;justify-content:space-between;font-size:13.5px;padding:5px 0;color:var(--muted)}
.cx-res .dc{color:var(--ok);font-weight:700}
.cx-res .tt{border-top:1px solid var(--line);margin-top:6px;padding-top:10px;color:var(--fg);font-size:18px;font-weight:800}
.cx-res p{margin:8px 0 0;font-size:11.5px;color:var(--muted);line-height:1.4}
.cx-vac{margin-top:10px;width:100%;border:0;background:transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:700;padding:8px;border-radius:10px;cursor:pointer}
.cx-vac.on{background:#FEE4E2;color:#B42318}
.cx-f{display:flex;align-items:center;gap:12px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--surface);box-shadow:0 -8px 24px rgba(0,0,0,.06)}
.cx-ft{display:flex;flex-direction:column;min-width:0;font-variant-numeric:tabular-nums}.cx-ft small{font-size:11.5px;color:var(--muted)}.cx-ft b{font-size:21px;letter-spacing:-.01em}.cx-ft em{font-style:normal;font-size:11.5px;font-weight:800;color:var(--ok)}
.cx-go{margin-left:auto;flex:1;max-width:220px;height:54px;border:0;border-radius:14px;background:var(--accent);color:var(--accent-fg);font:inherit;font-size:16.5px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}
.cx-f2{flex-direction:column;align-items:stretch;gap:8px}
.cx-wa{font-weight:800!important;height:54px;display:flex!important;align-items:center;justify-content:center;gap:10px;font-size:16px!important}
.cx-alt{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cx-alt .btn{display:flex;align-items:center;justify-content:center;gap:8px;height:46px;padding:0}
.cx-mini{width:100%;display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:var(--fg);font:inherit;text-align:left;cursor:pointer;margin-bottom:14px}
.cx-mini b{display:block;font-size:14.5px}.cx-mini small{font-size:12px;color:var(--muted)}
.cx-th{display:flex}.cx-th img,.cx-th i{width:34px;height:34px;border-radius:9px;background:#fff;border:2px solid var(--bg);object-fit:contain;margin-left:-12px}.cx-th>:first-child{margin-left:0}
.cx-dg{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:14px;border:1.5px solid var(--accent);background:color-mix(in srgb,var(--accent) 7%,var(--surface));margin-bottom:10px}
.cx-dg small{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);font-weight:700}.cx-dg b{display:block;font-size:15px}.cx-dg span{font-size:12.5px;color:var(--muted)}
.cx-dg button{flex:none;border:0;background:transparent;color:var(--accent);font:inherit;font-weight:800;font-size:14px;padding:8px;cursor:pointer}
.cx-como{margin-top:16px;padding:12px 14px;border-radius:14px;background:var(--bg)}.cx-como p{margin:0;font-size:12.5px;color:var(--muted);line-height:1.45}
@media (min-width:700px){.sheet.cxs{align-items:center;justify-content:center}.sheet.cxs>.cx{max-width:560px;height:88vh;border-radius:22px}}
/* Camión del pedido */
.kb{position:relative;display:block;width:100%;height:76px;border-radius:16px;background:#0B3A2D;color:#fff;overflow:hidden}
.kb .road{position:absolute;left:0;right:0;bottom:0;height:12px;background:#06241B}
.kb .road::after{content:"";position:absolute;left:0;right:-40px;top:5px;height:2px;background:repeating-linear-gradient(90deg,#F4F7F5 0 16px,transparent 16px 40px);opacity:.65}
.kb svg{position:absolute;left:0;bottom:6px;width:132px;height:60px;overflow:visible;transform:translateX(-150px)}
.kb .msg{position:absolute;left:158px;right:12px;top:0;bottom:12px;display:flex;align-items:center;font-weight:700;font-size:15px;line-height:1.25}
.kb .hz{opacity:0}.kb.wait .msg{color:#FFC79E}.kb.wait .hz{animation:khz 1s steps(1) infinite}
@keyframes khz{0%{opacity:1}50%{opacity:.15}}
.k-fin{display:flex;flex-direction:column;gap:3px}.k-fin b{font-size:19px;color:var(--ok)}.k-fin span{font-size:14px;color:var(--fg);line-height:1.4}
.k-fin.w b{color:var(--of)}
a.cx-wa{text-decoration:none}
@media (prefers-reduced-motion:reduce){.kb.wait .hz{animation:none;opacity:1}}
.venc{margin:0;padding:12px 16px;background:var(--of-bg);color:var(--fg);font-size:14px;line-height:1.45}
`;
const CAT_JS = String.raw`
(function(){
var D = JSON.parse(document.getElementById('datos').textContent);
var KEY = 'catalogo_'+D.id, C = {}, filtro = '', q = '', modo = {}, cat = '', fam = '';
try { var g = JSON.parse(localStorage.getItem(KEY)||'{}'); C = g.c||{}; modo = g.m||{}; } catch(e){}
function guardar(){ try { localStorage.setItem(KEY, JSON.stringify({c:C,m:modo})); } catch(e){} }
function clp(n){ return '$'+Math.round(n).toLocaleString('es-CL'); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
var P = {}; D.p.forEach(function(p){ P[p.s]=p; });
function md(p){ if (p.x<=1 || p.v==='u') return 'u'; if (p.v==='e') return 'd'; return modo[p.s]||'d'; }
function uds(p,c,m){ return m==='d' ? c*p.x : c; }
function envN(p){ return p.e==='c' ? 'Caja' : p.e==='t' ? 'Tira' : 'Display'; }
function envC(p,c){ var b = envN(p).toLowerCase(); return c+' '+(c===1 ? b : (b==='display' ? 'displays' : b+'s')); }
function sub(p,c,m){ return uds(p,c,m)*p.p; }
function items(){ return Object.keys(C).filter(function(s){ return C[s]>0 && P[s]; }); }
function total(){ return items().reduce(function(a,s){ return a+sub(P[s],C[s],md(P[s])); },0); }
var $ = function(s){ return document.querySelector(s); };
function esOf(p){ return !!(p.o || p.pm); }
function ahorro(p){ return p.l && p.l>p.p ? p.l-p.p : 0; }
function diasRest(){ var m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(D.vence||''); if (!m) return null; var h = new Date(); return Math.round((Date.UTC(+m[3], +m[2]-1, +m[1]) - Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()))/864e5); }
function vencido(){ var d = diasRest(); return d!=null && d<0; }
function nOf(){ return D.p.filter(function(p){ return esOf(p) && !p.a; }).length; }
function tarjetaV(p){
  var c = C[p.s]||0, m = md(p), a = ahorro(p);
  return '<article class="card vc" data-s="'+esc(p.s)+'"><div class="ph">'+(p.i?'<img loading="lazy" alt="" src="'+p.i+'">':'<span class="sin">Sin foto</span>')+
    (p.o?'<span class="pct'+(p.o.charAt(0)==='−'?'':' esp')+'">'+esc(p.o)+'</span>':'')+'</div>'+
    '<div class="in2"><div class="d">'+esc(p.d)+'</div>'+(p.l?'<span class="an">Antes <s>'+clp(p.l)+'</s></span>':'')+'<div class="np">'+clp(p.p)+' <small style="font-size:11px;font-weight:600;color:#6B7280">c/u</small></div>'+
    (a?'<span class="ah">Ahorras '+clp(a)+' c/u</span>':p.pm?'<span class="ah" style="background:#FEF3C7;color:#9A3412">'+esc(p.pm)+'</span>':'')+
    (c?'<div class="step"><button data-q="-1" aria-label="Quitar uno">−</button><b>'+c+' '+(m==='d'?(p.e==='c'?(c===1?'caja':'cajas'):p.e==='t'?(c===1?'tira':'tiras'):'disp'):'un')+'</b><button data-q="1" aria-label="Agregar uno">+</button></div>':'<button class="add" data-q="1">Agregar</button>')+
    '</div></article>';
}
function vitrina(){
  var l = D.p.filter(function(p){ return esOf(p) && !p.a; }).sort(function(a,b){ return (b.l?(b.l-b.p)/b.l:0)-(a.l?(a.l-a.p)/a.l:0); });
  if (!l.length) return '';
  var d = diasRest(), cnt = d==null || d<0 ? '' : '<div class="cnt'+(d<=2?' urg':'')+'"><b>'+(d<=0?'Hoy':d)+'</b><span>'+(d<=0?'último día':d===1?'día':'días')+'</span></div>';
  return '<section class="vit" aria-label="Ofertas de la semana"><div class="vit-h"><div><small>🔥 Ofertas de la semana</small><h2>'+l.length+' producto'+(l.length>1?'s':'')+' con precio rebajado</h2></div>'+cnt+'</div>'+
    '<div class="vit-l">'+l.slice(0,12).map(tarjetaV).join('')+'</div>'+
    '<button class="vit-ver" data-f="of">Ver todas las ofertas →</button></section>';
}
function tarjeta(p){
  var m = md(p), c = C[p.s]||0, ag = p.a;
  var eN = envN(p), env = p.x>1 && p.v!=='u' && m==='d';
  /* primero el precio por unidad; debajo el total del envase */
  var prDisp = p.x>1 && p.v!=='u' ? '<span>'+eN+' x'+p.x+': <b style="font-size:14px;color:var(--fg)">'+clp(p.x*p.p)+'</b>'+(p.v==='e'?' · solo por '+eN.toLowerCase():'')+'</span>' : '';
  return '<article class="card'+(ag?' ag':'')+(esOf(p)&&!ag?' of':'')+'" data-s="'+esc(p.s)+'">'+
    '<div class="ph">'+(p.i?'<img loading="lazy" alt="" src="'+p.i+'">'+'<span class="lupa"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5M8 10.5h5M10.5 8v5"/></svg></span>':'<span class="sin">Sin foto</span>')+(p.o&&!ag?'<span class="badge">'+esc(p.o)+'</span>':'')+(ag?'<span class="cinta">'+(ag===2?'En camino':'Agotado')+'</span>':'')+'</div>'+
    '<div class="info"><div class="d">'+esc(p.d)+'</div><div class="sku">SKU '+esc(p.s)+'</div>'+(p.pm?'<div class="pm">'+esc(p.pm)+'</div>':'')+
    '<div class="pr">'+(p.l?'<span class="an">Antes <s>'+clp(p.l)+' c/u</s></span>':'')+'<b>'+clp(p.p)+' <small style="font-size:12px;font-weight:500;color:var(--muted)">c/u</small></b>'+(ahorro(p)&&!ag?'<span class="ah">Ahorras '+clp(ahorro(p))+' c/u</span>':'')+prDisp+'</div>'+
    (ag===2?'<div class="trx">🚚 '+esc(D.ta||'Producto en tránsito a la sucursal')+'. Puedes pedirlo igual.</div>':ag?'<div class="trx ago">Sin stock por ahora. Puedes pedirlo y te confirmamos.</div>':'')+
    ((p.x>1&&!p.v?'<div class="seg"><button data-m="d" aria-pressed="'+(m==='d')+'">'+eN+' x'+p.x+'</button><button data-m="u" aria-pressed="'+(m==='u')+'">Unidad</button></div>':(p.x>1?'<div class="seg"><span style="padding:6px 10px;font-size:12px;color:var(--muted)">Solo '+(p.v==='u'?'por unidad':(p.e==='c'?'por caja':p.e==='t'?'por tira':'por display')+' x'+p.x)+'</span></div>':''))+
      (c?'<div class="step"><button data-q="-1" aria-label="Quitar uno">−</button><b>'+c+' '+(m==='d'?(p.e==='c'?(c===1?'caja':'cajas'):p.e==='t'?(c===1?'tira':'tiras'):'disp'):'un')+'</b><button data-q="1" aria-label="Agregar uno">+</button></div>':'<button class="add" data-q="1">'+(ag?'Pedir igual':'Agregar')+'</button>'))+
    '</div></article>';
}
function lista(){
  var n = norm(q);
  return D.p.filter(function(p){ return (!n || norm(p.d+' '+p.s+' '+p.f+' '+p.c).indexOf(n)>=0) && (!cat || p.c===cat) && (!fam || p.f===fam) && (filtro!=='of' || esOf(p)) && (filtro!=='car' || C[p.s]>0); });
}
function pintar(){
  var l = lista();
  var fs = [], fe = $('#fams');
  if (cat) D.p.forEach(function(p){ if (p.c===cat && p.f && fs.indexOf(p.f)<0) fs.push(p.f); });
  if (fe){ fe.innerHTML = fs.length>1 ? fs.map(function(x){ return '<button class="chip" data-g="'+esc(x)+'">'+esc(x)+'</button>'; }).join('') : ''; fe.hidden = !(fs.length>1); }
  var h = '', ult = null, ultF = null;
  if (!q && !cat && !filtro) h += vitrina();
  if (filtro==='of') l = l.slice().sort(function(a,b){ return (a.a?1:0)-(b.a?1:0); });
  l.forEach(function(p){ if (p.c!==ult){ ult = p.c; ultF = null; h += '<h2 class="gt">'+esc(p.c)+'</h2>'; } if (p.f && p.f!==ultF){ h += '<h3 class="gf">'+esc(p.f)+'</h3>'; } ultF = p.f; h += tarjeta(p); });
  $('#grid').innerHTML = l.length ? h : '<div class="vacio">No hay productos que coincidan.</div>';
  barra();
}
function barra(){
  var its = items(), t = total();
  var b = $('#ver');
  b.disabled = !its.length;
  var ah = its.length ? ahTot() : 0, ult = its.slice(-3).reverse();
  b.innerHTML = its.length
    ? '<span class="vb-th" aria-hidden="true">'+ult.map(function(s){ return P[s].i?'<img alt="" src="'+P[s].i+'">':'<i>'+esc(String(P[s].d||'?').charAt(0))+'</i>'; }).join('')+'<b class="vb-n">'+its.length+'</b></span>'+
      '<span class="vb-tx"><b>Ver pedido</b><small>'+(ah>0?'Ahorras '+clp(ah):its.length+' producto'+(its.length>1?'s':''))+'</small></span><span class="vb-t">'+clp(t)+'<span aria-hidden="true">›</span></span>'
    : '<span class="vb-tx"><b>Tu pedido está vacío</b><small>Agrega productos con «Agregar»</small></span><span></span>';
  if (barra.n!=null && its.length!==barra.n || barra.t!=null && t!==barra.t){ b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  barra.n = its.length; barra.t = t;
  [].forEach.call(document.querySelectorAll('.chip'), function(x){ var c = x.getAttribute('data-c'), f = x.getAttribute('data-f'), g = x.getAttribute('data-g'); x.setAttribute('aria-pressed', g!==null ? g===fam : c!==null ? c===cat : (f==='' ? (filtro==='' && !cat) : f===filtro)); });
}
function cambiar(s, d){ var c = (C[s]||0)+d; if (c<=0) delete C[s]; else C[s]=c; guardar(); [].forEach.call(document.querySelectorAll('.card[data-s="'+CSS.escape(s)+'"]'), function(el){ el.outerHTML = el.classList.contains('vc') ? tarjetaV(P[s]) : tarjeta(P[s]); }); barra(); }
document.addEventListener('click', function(e){
  var t = e.target.closest('button,[data-f]'); if (!t) return;
  var card = t.closest('.card');
  if (card && t.hasAttribute('data-q')) return cambiar(card.getAttribute('data-s'), +t.getAttribute('data-q'));
  if (card && t.hasAttribute('data-m')){ var s = card.getAttribute('data-s'); modo[s] = t.getAttribute('data-m'); guardar(); card.outerHTML = card.classList.contains('vc') ? tarjetaV(P[s]) : tarjeta(P[s]); barra(); return; }
  if (t.hasAttribute('data-g')){ fam = fam===t.getAttribute('data-g') ? '' : t.getAttribute('data-g'); pintar(); return; }
  if (t.hasAttribute('data-c')){ cat = cat===t.getAttribute('data-c') ? '' : t.getAttribute('data-c'); fam = ''; pintar(); return; }
  if (t.hasAttribute('data-f')){ if (t.getAttribute('data-f')==='') { cat = ''; fam = ''; } filtro = filtro===t.getAttribute('data-f') ? '' : t.getAttribute('data-f'); pintar(); if (t.classList.contains('vit-ver')) window.scrollTo({top:0, behavior:'smooth'}); return; }
  if (t.id==='ver') return abrir();
  if (t.hasAttribute('data-cerrar')) return cerrar();
  if (t.hasAttribute('data-lq')){ var ls = t.getAttribute('data-ls'), dq = +t.getAttribute('data-lq'); if (dq<0 && C[ls]===1) return quitarL(ls); cambiar(ls, dq); return abrir(); }
  if (t.hasAttribute('data-ld')) return quitarL(t.getAttribute('data-ld'));
  if (t.hasAttribute('data-lm')){ var lm = t.getAttribute('data-ls'); modo[lm] = t.getAttribute('data-lm'); guardar(); refrescarCards(lm); return abrir(); }
  if (t.hasAttribute('data-sa')){ cambiar(t.getAttribute('data-sa'), 1); return abrir(); }
  if (t.hasAttribute('data-paso')){ guardarNota(); return abrir(+t.getAttribute('data-paso')); }
  if (t.getAttribute('data-cx')==='deshacer'){ if (DESH){ C[DESH.s] = DESH.c; if (DESH.m) modo[DESH.s] = DESH.m; guardar(); var ds = DESH.s; DESH = null; refrescarCards(ds); } return abrir(); }
  if (t.getAttribute('data-cx')==='editar'){ var dd = $('#cx-datos'); if (dd){ dd.hidden = false; t.closest('.cx-dg').remove(); $('#f-n').focus(); } return; }
  if (t.id==='vaciar'){ if (!VAC){ VAC = 1; t.textContent = '¿Seguro? Toca otra vez para vaciar'; t.classList.add('on'); setTimeout(function(){ VAC = 0; var v = $('#vaciar'); if (v){ v.textContent = 'Vaciar pedido'; v.classList.remove('on'); } }, 3500); return; } VAC = 0; C = {}; DESH = null; guardar(); cerrar(); pintar(); return; }
});
document.addEventListener('change', function(e){ var li = e.target.getAttribute && e.target.getAttribute('data-li'); if (li) fijarCant(li, e.target.value); });
document.addEventListener('keydown', function(e){ if (e.key==='Enter' && e.target.getAttribute && e.target.getAttribute('data-li')) e.target.blur(); if (e.key==='Escape' && !VZ && !$('#sheet').hidden) cerrar(); });
function guardarNota(){ var o = $('#f-o'); if (!o) return; try { var g = JSON.parse(localStorage.getItem(KEY+'_f')||'{}'); g.o = o.value; localStorage.setItem(KEY+'_f', JSON.stringify(g)); } catch(e){} }
document.addEventListener('input', function(e){ if (e.target.id==='q'){ q = e.target.value; pintar(); } if (/^f-/.test(e.target.id)){ e.target.style.borderColor=''; var er = $('#e-'+e.target.id.slice(2)); if (er) er.hidden = true; } });
/* ---------- Carrito (2.161): 2 pasos, líneas editables, ahorro, deshacer y sugerencias ---------- */
var PASO = 1, DESH = null, tDesh = 0, VAC = 0;
var IC = {
  x:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  tr:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  wa:'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
  qr:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>',
  ver:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>',
  bag:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  ok:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>'
};
function udsTxt(p,c,m){ return m==='d' ? envC(p,c)+' · '+uds(p,c,m)+' un' : c+' unidad'+(c>1?'es':''); }
function ahTot(){ return items().reduce(function(a,s){ var p = P[s]; return a+ahorro(p)*uds(p,C[s],md(p)); },0); }
function udsTot(){ return items().reduce(function(a,s){ return a+uds(P[s],C[s],md(P[s])); },0); }
function lineaC(s){
  var p = P[s], m = md(p), c = C[s], a = ahorro(p)*uds(p,c,m), cambia = p.x>1 && !p.v, e = esc(s);
  return '<li class="cl'+(p.a?' cl-ag':'')+'" data-s="'+e+'">'+
    '<div class="cl-ph">'+(p.i?'<img alt="" src="'+p.i+'">':'<span>'+esc(String(p.d||'?').charAt(0))+'</span>')+(c>1?'<b class="cl-n">'+c+'</b>':'')+'</div>'+
    '<div class="cl-in"><div class="cl-t">'+esc(p.d)+'</div>'+
      '<div class="cl-tags"><span class="cl-sku">SKU '+e+'</span>'+(p.o?'<span class="tg of">'+esc(p.o)+'</span>':'')+(p.pm?'<span class="tg pm">'+esc(p.pm)+'</span>':'')+(p.a===2?'<span class="tg tr">En camino</span>':p.a?'<span class="tg ag">Sin stock · se confirma</span>':'')+'</div>'+
      '<div class="cl-pr"><b>'+clp(p.p)+'</b> c/u'+(p.l?' <s>'+clp(p.l)+'</s>':'')+(m==='d'?' <span>· '+envN(p)+' x'+p.x+' '+clp(p.p*p.x)+'</span>':'')+'</div>'+
      (cambia?'<div class="cl-seg" role="group" aria-label="Comprar por"><button data-ls="'+e+'" data-lm="d" aria-pressed="'+(m==='d')+'">'+envN(p)+' x'+p.x+'</button><button data-ls="'+e+'" data-lm="u" aria-pressed="'+(m==='u')+'">Unidad</button></div>':'')+
      '<div class="cl-row"><div class="qty"><button data-ls="'+e+'" data-lq="-1" aria-label="'+(c===1?'Quitar del pedido':'Uno menos')+'">'+(c===1?IC.tr:'−')+'</button>'+
        '<input class="qn" data-li="'+e+'" type="text" inputmode="numeric" pattern="[0-9]*" value="'+c+'" aria-label="Cantidad de '+esc(p.d)+'">'+
        '<button data-ls="'+e+'" data-lq="1" aria-label="Uno más">+</button></div>'+
      '<div class="cl-sub"><b>'+clp(sub(p,c,m))+'</b><small>'+udsTxt(p,c,m)+'</small>'+(a?'<em>Ahorras '+clp(a)+'</em>':'')+'</div></div></div>'+
    '<button class="cl-x" data-ld="'+e+'" aria-label="Quitar '+esc(p.d)+' del pedido">'+IC.x+'</button></li>';
}
function sugeridos(){
  return D.p.filter(function(p){ return esOf(p) && !p.a && !C[p.s]; }).sort(function(a,b){ return (ahorro(b)/(b.l||1)) - (ahorro(a)/(a.l||1)); }).slice(0,8);
}
function encabezado(){
  var dias = diasRest();
  return '<header class="cx-h"><span class="cx-grab" aria-hidden="true"></span>'+
    '<div class="cx-ht"><div><h2 id="cx-tit">'+(PASO===1?'Tu pedido':'Entrega y envío')+'</h2><small>'+(D.emp?esc(D.emp)+' · ':'')+(dias!=null&&dias>=0?'precios válidos '+(dias===0?'hasta hoy':dias===1?'hasta mañana':'por '+dias+' días'):'precios por confirmar')+'</small></div>'+
    '<button class="cx-cl" data-cerrar aria-label="Cerrar">'+IC.x+'</button></div>'+
    '<ol class="cx-st" aria-label="Pasos"><li class="'+(PASO===1?'on':'ok')+'"><button data-paso="1"'+(PASO===1?' aria-current="step"':'')+'><i>'+(PASO>1?IC.ok:'1')+'</i>Pedido</button></li><li class="'+(PASO===2?'on':'')+'"><button data-paso="2"'+(PASO===2?' aria-current="step"':'')+'><i>2</i>Entrega y envío</button></li></ol></header>';
}
function abrir(paso){
  var its = items(); if (!its.length && !DESH) return cerrar();
  if (paso) PASO = paso; if (!its.length) PASO = 1;
  var sh = $('#sheet'), pan = sh.querySelector('.cx-body'), top = pan && !paso ? pan.scrollTop : 0;
  var t = total(), ah = ahTot(), nAg = its.filter(function(s){ return P[s].a; }).length;
  var f = {}; try { f = JSON.parse(localStorage.getItem(KEY+'_f')||'{}'); } catch(e){}
  var b = '';
  if (PASO===1){
    b += DESH ? '<div class="cx-undo" role="status"><span>Quitaste <b>'+esc(P[DESH.s].d)+'</b></span><button data-cx="deshacer">Deshacer</button></div>' : '';
    if (!its.length) b += '<div class="cx-vacio">'+IC.bag+'<b>Tu pedido está vacío</b><button class="btn" data-cerrar>Ver productos</button></div>';
    if (ah>0) b += '<div class="cx-ah"><span class="cx-ah-i">%</span><div><b>Estás ahorrando '+clp(ah)+'</b><small>con las ofertas de tu pedido</small></div></div>';
    if (nAg) b += '<div class="cx-av"><b>'+nAg+(nAg===1?' producto llega':' productos llegan')+' después.</b> Lo pedimos igual y te confirmamos la fecha.</div>';
    b += '<ul class="cx-ls">'+its.map(lineaC).join('')+'</ul>';
    var sg = sugeridos();
    if (sg.length && its.length) b += '<section class="cx-sg"><h3>Ofertas que te pueden servir</h3><div class="cx-sgl">'+sg.map(function(p){ return '<article class="sg"><div class="sg-ph">'+(p.i?'<img loading="lazy" alt="" src="'+p.i+'">':'')+(p.o?'<span>'+esc(p.o)+'</span>':'')+'</div><div class="sg-t">'+esc(p.d)+'</div><div class="sg-p"><b>'+clp(p.p)+'</b>'+(p.l?' <s>'+clp(p.l)+'</s>':'')+'</div><button data-sa="'+esc(p.s)+'" aria-label="Agregar '+esc(p.d)+'">+ Agregar</button></article>'; }).join('')+'</div></section>';
    if (its.length) b += '<section class="cx-res"><h3>Resumen</h3>'+
      '<div><span>Productos</span><span>'+its.length+' · '+udsTot()+' unidades</span></div>'+
      (ah>0?'<div><span>Precio normal</span><span>'+clp(t+ah)+'</span></div><div class="dc"><span>Descuentos</span><span>−'+clp(ah)+'</span></div>':'')+
      '<div class="tt"><span>Total estimado</span><span>'+clp(t)+'</span></div>'+
      '<p>'+(D.iva?'Precios con IVA incluido.':'Precios netos, más IVA.')+(vencido()?' Precios por confirmar: eran válidos hasta el ':' Válidos hasta el ')+esc(D.vence)+'. Sujeto a confirmación de stock.</p>'+
      '<button class="cx-vac" id="vaciar">'+(VAC?'¿Seguro? Toca otra vez para vaciar':'Vaciar pedido')+'</button></section>';
  } else {
    b += '<button class="cx-mini" data-paso="1"><span class="cx-th">'+its.slice(0,4).map(function(s){ return P[s].i?'<img alt="" src="'+P[s].i+'">':'<i></i>'; }).join('')+'</span><span><b>'+its.length+(its.length===1?' producto':' productos')+' · '+clp(t)+'</b><small>Toca para revisar o cambiar</small></span></button>';
    var guardado = !D.cli && f.n && rutOk(f.r) && f.d;
    if (D.cli) b += '<div class="fija"><b>🔒 Pedido a nombre de '+esc(D.cli.n)+'</b><span>'+[D.cli.c?'Cód. '+esc(D.cli.c):'', D.cli.r?'RUT '+esc(D.cli.r):'', esc(D.cli.d||'')].filter(Boolean).join(' · ')+'</span><span>Tu vendedor lo recibe directo en tu ficha.</span></div>'+
      '<input type="hidden" id="f-n" value="'+esc(D.cli.n)+'"><input type="hidden" id="f-r" value="'+esc(D.cli.r||'')+'"><input type="hidden" id="f-d" value="'+esc(D.cli.d||'')+'">';
    else {
      if (guardado) b += '<div class="cx-dg"><div><small>Enviar a</small><b>'+esc(f.n)+'</b><span>RUT '+esc(f.r)+' · '+esc(f.d)+'</span></div><button data-cx="editar">Cambiar</button></div>';
      b += '<div id="cx-datos"'+(guardado?' hidden':'')+'><p class="nota">Con estos datos tu vendedor identifica el pedido. Se guardan en este teléfono para la próxima vez.</p>'+
        '<label for="f-n">Nombre del local o razón social *</label><input class="in" id="f-n" value="'+esc(f.n||'')+'" autocomplete="organization">'+
        '<label for="f-r">RUT *</label><input class="in" id="f-r" inputmode="text" placeholder="12.345.678-9" value="'+esc(f.r||'')+'"><div class="err" id="e-r" hidden></div>'+
        '<label for="f-d">Dirección de entrega *</label><input class="in" id="f-d" value="'+esc(f.d||'')+'" autocomplete="street-address" placeholder="Calle, número, comuna"></div>';
    }
    b += '<label for="f-o">Observaciones (opcional)</label><textarea class="in" id="f-o" rows="2" placeholder="Ej.: entregar después de las 15:00">'+esc(f.o||'')+'</textarea>'+
      '<div class="cx-como"><h3>¿Cómo lo envías?</h3><p><b>WhatsApp:</b> le llega a tu vendedor el detalle completo con tus datos. <b>QR:</b> mandas solo la imagen y él lo carga con un toque.</p></div>';
  }
  var pie = PASO===1
    ? (its.length ? '<footer class="cx-f"><div class="cx-ft"><small>Total estimado</small><b>'+clp(t)+'</b>'+(ah>0?'<em>Ahorras '+clp(ah)+'</em>':'')+'</div><button class="cx-go" data-paso="2">Continuar <span aria-hidden="true">→</span></button></footer>' : '')
    : '<footer class="cx-f cx-f2"><button class="btn wa cx-wa" id="enviar">'+IC.wa+'Enviar pedido por WhatsApp</button>'+(window.qrcode?'<div class="cx-alt"><button class="btn" id="enviarqr">'+IC.qr+'Enviar QR</button><button class="btn" id="verqr">'+IC.ver+'Mostrar QR</button></div>':'')+'</footer>';
  sh.innerHTML = '<div class="cx" role="dialog" aria-modal="true" aria-labelledby="cx-tit">'+encabezado()+'<div class="cx-body">'+b+'</div>'+pie+'</div>';
  sh.classList.add('cxs'); sh.hidden = false; document.body.style.overflow = 'hidden';
  if (!history.state || !history.state.cx) history.pushState({cx:1}, '');
  var nb = sh.querySelector('.cx-body'); if (nb) nb.scrollTop = top;
  if ($('#enviar')) $('#enviar').onclick = enviar; if ($('#verqr')) $('#verqr').onclick = verQR; if ($('#enviarqr')){ $('#enviarqr').onclick = enviarQR; prepQR(); }
}
function quitarL(s){ DESH = {s:s, c:C[s], m:modo[s]}; delete C[s]; guardar(); clearTimeout(tDesh); tDesh = setTimeout(function(){ DESH = null; var u = document.querySelector('.cx-undo'); if (u) u.remove(); if (!items().length && !$('#sheet').hidden && document.querySelector('.cx')) abrir(); }, 6000); refrescarCards(s); abrir(); }
function refrescarCards(s){ [].forEach.call(document.querySelectorAll('.card[data-s="'+CSS.escape(s)+'"]'), function(el){ el.outerHTML = el.classList.contains('vc') ? tarjetaV(P[s]) : tarjeta(P[s]); }); barra(); }
function fijarCant(s, n){ n = Math.max(0, Math.min(9999, parseInt(n,10)||0)); if (!n) return quitarL(s); C[s] = n; guardar(); refrescarCards(s); abrir(); }
function nRut(s){ return String(s||'').toUpperCase().replace(/[^0-9K]/g,''); }
function rutOk(s){ var t = nRut(s); if (t.length<7 || t.length>9) return false; var cu = t.slice(0,-1), dv = t.slice(-1), su = 0, m = 2; for (var i = cu.length-1; i >= 0; i--){ su += (+cu[i])*m; m = m===7 ? 2 : m+1; } var r = 11-(su%11); return dv === (r===11 ? '0' : r===10 ? 'K' : String(r)); }
function fRut(s){ var t = nRut(s); return t.length<2 ? s : t.slice(0,-1).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+t.slice(-1); }
function marcar(id, msg){ var dd = $('#cx-datos'); if (dd && dd.hidden){ dd.hidden = false; var dg = document.querySelector('.cx-dg'); if (dg) dg.remove(); } var el = $('#'+id); if (!el) return; el.style.borderColor = 'var(--of)'; el.focus(); var e = $('#e-'+id.slice(2)); if (e && msg){ e.textContent = msg; e.hidden = false; } }
var FD = null;
function datosF(){
  var g = function(id){ var el = $('#'+id); return el ? String(el.value||'').trim() : ''; };
  var f = {n:g('f-n'), r:g('f-r'), d:g('f-d'), o:g('f-o')};
  if (!D.cli){
    if (!f.n){ marcar('f-n'); return null; }
    if (!rutOk(f.r)){ marcar('f-r', f.r ? 'Revisa el RUT: el dígito verificador no corresponde.' : 'Escribe el RUT del local, ej. 12.345.678-9.'); return null; }
    f.r = fRut(f.r); if ($('#f-r')) $('#f-r').value = f.r;
    if (f.d.length < 5){ marcar('f-d'); return null; }
  }
  try { localStorage.setItem(KEY+'_f', JSON.stringify(f)); } catch(e){}
  FD = f; return f;
}
function hsh(t){ var h = 2166136261; for (var i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h>>>0).toString(36); }
function b64u(t){ return btoa(unescape(encodeURIComponent(t))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function textoQR(){
  var cod = []; items().forEach(function(s){ cod.push(s+'*'+C[s]+md(P[s])); });
  var f = FD || {}, base = (D.cli&&D.cli.c?D.cli.c+':':'')+cod.join(','), hoyS = new Date().toISOString().slice(0,10);
  var ide = {id:'C'+hsh(base+'|'+(f.r||f.n||'')+'|'+hoyS), t:Date.now(), n:f.n||'', r:f.r||'', d:f.d||''}; if (f.o) ide.o = f.o.slice(0,140);
  var codigo = base+'~'+b64u(JSON.stringify(ide));
  return {codigo:codigo, id:ide.id, txt: D.app ? D.app+'#ra='+encodeURIComponent(codigo) : '#RA:'+codigo};
}
function pngQR(txt, nombre){
  var q = qrcode(0,'M'); q.addData(txt,'Byte'); q.make(); var n = q.getModuleCount(), s = Math.max(6, Math.floor(760/(n+8))), W = Math.max(900, s*(n+8)+80), qs = s*(n+8);
  var its = items(), H = 170 + qs + 190, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var cx = cv.getContext('2d');
  cx.fillStyle = '#fff'; cx.fillRect(0,0,W,H); cx.fillStyle = '#16A34A'; cx.fillRect(0,0,W,130);
  cx.fillStyle = '#fff'; cx.font = '800 46px system-ui,sans-serif'; cx.fillText('Pedido por catálogo', 40, 62); cx.font = '500 30px system-ui,sans-serif'; cx.fillText((nombre||'Cliente').slice(0,40), 40, 108);
  var x0 = Math.round((W-qs)/2), y0 = 150; cx.fillStyle = '#0b1220';
  for (var y=0;y<n;y++) for (var x=0;x<n;x++) if (q.isDark(y,x)) cx.fillRect(x0+(x+4)*s, y0+(y+4)*s, s, s);
  cx.fillStyle = '#111'; cx.font = '700 36px system-ui,sans-serif'; cx.fillText(its.length+(its.length===1?' producto':' productos')+' · '+clp(total()), 40, y0+qs+60);
  cx.fillStyle = '#556'; cx.font = '26px system-ui,sans-serif'; cx.fillText('Vendedor: abre Rumbo → Escanear QR → Leer desde imagen,', 40, y0+qs+110); cx.fillText('o comparte esta imagen a Rumbo.', 40, y0+qs+148);
  return cv;
}
function enviarQR(){
  var f = datosF(); if (!f) return;
  var file = window._qrFile;
  if (!file){ try { var cv = pngQR(textoQR().txt, f.n), u = cv.toDataURL('image/png'), bs = atob(u.split(',')[1]), a = new Uint8Array(bs.length); for (var i=0;i<bs.length;i++) a[i] = bs.charCodeAt(i); file = window._qrFile = new File([a], 'pedido-qr.png', {type:'image/png'}); } catch(e){} }
  /* Solo la imagen del QR: sin texto ni enlaces */
  if (file && navigator.canShare && navigator.canShare({files:[file]})){
    navigator.share({files:[file]}).catch(function(err){ if (!err || err.name!=='AbortError') respaldoQR(file); });
    return;
  }
  if (file) respaldoQR(file); else enviar();
}
/* Envía el pedido como texto por WhatsApp: funciona siempre, también dentro del visor de WhatsApp en iPhone.
   El vendedor lo carga en Rumbo pegando el mensaje (trae el código #RA). */
function waTexto(msg){ var u = 'https://wa.me/'+(D.wa||'')+'?text='+encodeURIComponent(msg); try { location.href = u; } catch(e){ window.open(u, '_blank'); } }
/* Prepara la imagen del QR al abrir la ventana, para compartirla en el mismo toque del botón */
function prepQR(){ window._qrFile = null; try { var n = ''; try { n = (JSON.parse(localStorage.getItem(KEY+'_f')||'{}').n) || ($('#f-n') && $('#f-n').value) || ''; } catch(e){} var cv = pngQR(textoQR().txt, n); cv.toBlob(function(b){ if (b) window._qrFile = new File([b], 'pedido-qr.png', {type:'image/png'}); }, 'image/png'); } catch(e){} }
function respaldoQR(blob){
  var url = URL.createObjectURL(blob), sh = $('#sheet');
  sh.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Enviar QR" style="text-align:center"><h2>Envía el QR en 2 pasos</h2>'+
    '<img alt="QR del pedido" src="'+url+'" style="width:min(80vw,320px);border-radius:12px;border:1px solid #ddd">'+
    '<p class="nota" style="text-align:left"><b>1.</b> Mantén el dedo sobre la imagen y elige <b>Descargar imagen</b> (o toca «Guardar imagen»).<br><b>2.</b> Toca «Abrir WhatsApp» y adjunta la imagen guardada en el chat del vendedor.</p>'+
    '<div class="btns"><a class="btn" href="'+url+'" download="pedido-qr.png">Guardar imagen</a><a class="btn wa" href="https://wa.me/'+D.wa+'">Abrir WhatsApp</a><button class="btn" data-cerrar>Volver</button></div></div>';
  sh.hidden = false;
}
function verQR(){
  if ($('#f-n') && !datosF()) return;
  var cod = []; items().forEach(function(s){ cod.push(s+'*'+C[s]+md(P[s])); });
  var txt = textoQR().txt;
  var q = qrcode(0,'M'); q.addData(txt,'Byte'); q.make(); var n = q.getModuleCount(), d = '';
  for (var y=0;y<n;y++) for (var x=0;x<n;x++) if (q.isDark(y,x)) d += 'M'+(x+4)+' '+(y+4)+'h1v1h-1z';
  var sh = $('#sheet'); sh.innerHTML = '<div role="dialog" aria-modal="true" aria-label="QR del pedido" style="text-align:center"><h2>Muéstrale este código al vendedor</h2><p class="nota">Lo escanea con Rumbo y tu pedido se carga solo.</p>'+
    '<svg viewBox="0 0 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges" style="width:min(80vw,340px);height:auto;background:#fff;border-radius:12px"><path d="'+d+'" fill="#0b1220"/></svg>'+'<div class="btns"><button class="btn wa" id="enviarqr2">Enviar QR por WhatsApp</button><button class="btn" id="guardarqr">Guardar imagen del QR</button></div>'+
    '<div class="tot"><span>'+items().length+(items().length===1?' producto':' productos')+'</span><span>'+clp(total())+'</span></div><div class="btns"><button class="btn" data-cerrar>Volver</button></div></div>';
  sh.hidden = false; prepQR(); $('#enviarqr2').onclick = function(){ abrir(); enviarQR(); };
  $('#guardarqr').onclick = function(){ if (window._qrFile) respaldoQR(window._qrFile); };
}
function cerrar(desdeAtras){ var sh = $('#sheet'); guardarNota(); sh.hidden = true; sh.innerHTML=''; sh.classList.remove('cxs'); document.body.style.overflow=''; PASO = 1; DESH = null; if (!desdeAtras && history.state && history.state.cx) history.back(); }
$('#sheet').addEventListener('click', function(e){ if (e.target.id==='sheet') cerrar(); });
function enviar(){
  var f = datosF(); if (!f) return;
  var its = items(), L = [], cod = [], tq = textoQR();
  L.push('*NUEVO PEDIDO · CATÁLOGO*'); if (D.emp) L.push(D.emp);
  L.push('━━━━━━━━━━━━━━━━━━');
  L.push('*Cliente:* '+f.n+(D.cli&&D.cli.c?' (Cód. '+D.cli.c+')':'')); if (f.r) L.push('*RUT:* '+f.r); if (f.d) L.push('*Dirección:* '+f.d);
  L.push('━━━━━━━━━━━━━━━━━━', '*DETALLE*');
  its.forEach(function(s,i){ var p = P[s], m = md(p), c = C[s];
    L.push('*'+(i+1)+'. '+p.d+'* _(SKU '+s+')_');
    if (p.a) L.push('    🚚 _'+(D.ta||'Producto en tránsito a la sucursal')+'_');
    L.push('    '+(m==='d' ? envC(p,c)+' x'+p.x+' ('+uds(p,c,m)+' un)' : c+' unidad'+(c>1?'es':''))+' · '+clp(p.p)+' c/u');
    L.push('    Subtotal: *'+clp(sub(p,c,m))+'*');
    cod.push(s+'*'+c+m); });
  L.push('━━━━━━━━━━━━━━━━━━', '*TOTAL ESTIMADO: '+clp(total())+'*'+(D.iva?' _(IVA incluido)_':' _(neto)_'));
  if (f.o) L.push('', '*Observaciones:* '+f.o);
  if (vencido()) L.push('', '_Precios por confirmar: el catálogo valía hasta el '+D.vence+'_');
  L.push('', '_Pedido sujeto a confirmación de stock y precios vigentes._', '_N° de pedido: '+tq.id+'_');
  var url = 'https://wa.me/'+D.wa+'?text='+encodeURIComponent(L.join('\n'));
  camion(url);
}
/* ---------- Camión del pedido: carga las cajas y parte; sin señal espera ---------- */
var KSVG = '<svg viewBox="0 0 132 60" aria-hidden="true"><ellipse cx="66" cy="55" rx="60" ry="3" fill="#000" opacity=".28"/><rect x="5" y="14" width="80" height="30" fill="#8fa79c"/><g class="k-boxes"></g><g class="k-cover"><rect x="3" y="4" width="84" height="40" rx="4" fill="#fff"/><rect x="3" y="4" width="84" height="6" rx="3" fill="#e3ebe7"/></g><rect x="3" y="26" width="84" height="18" rx="3" fill="#fff"/><rect x="3" y="38" width="84" height="6" fill="#d3dfd9"/><g class="k-logo"><circle cx="45" cy="25" r="10" fill="#0b3a2d"/><path d="M51 19l-4 8-8 4 4-8z" fill="#fff"/><path d="M51 19l-4 8-4-4z" fill="#ff8a3d"/></g><path d="M89 14h17c3 0 5 1 7 4l9 13c2 2 3 4 3 7v8H89z" fill="#ff8a3d"/><path d="M89 38h36v8H89z" fill="#d9641c"/><path d="M96 19h10c2 0 3 .6 4 2l7 11H96z" fill="#d8f0ff"/><path d="M96 19h6l-6 9z" fill="#fff" opacity=".7"/><rect x="95" y="36" width="7" height="2" rx="1" fill="#7a3409"/><rect x="121" y="37" width="5" height="5" rx="1.5" fill="#fff3c4"/><g class="hz" fill="#ffd23d"><rect x="120" y="35" width="7" height="8" rx="2"/><rect x="0" y="34" width="6" height="8" rx="2"/></g><rect x="3" y="44" width="123" height="4" fill="#1c2824"/><g class="k-wheels"></g></svg>';
function camion(url){
  var pie = document.querySelector('.cx-f2'), its = items(), n = Math.min(4, its.length);
  if (!pie || !pie.animate){ location.href = url; return; }
  if (pie.getAttribute('data-k')) return;   /* un solo pedido por toque */
  pie.setAttribute('data-k','1');
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  pie.innerHTML = '<div class="kb"><span class="road"></span>'+KSVG+'<span class="msg">Cargando tu pedido</span></div><div role="status" class="k-fin" hidden></div>';
  var kb = pie.querySelector('.kb'), svg = kb.querySelector('svg'), msg = kb.querySelector('.msg'), fin = pie.querySelector('.k-fin');
  var q = function(c){ return svg.querySelector('.k-'+c); }, vivo = function(){ return document.contains(pie); };
  q('wheels').innerHTML = [24,104].map(function(x){ return '<g style="transform-origin:'+x+'px 48px"><circle cx="'+x+'" cy="48" r="8.5" fill="#111816"/><circle cx="'+x+'" cy="48" r="4" fill="#cfd9d4"/><path d="M'+(x-4)+' 48h8M'+x+' 44v8" stroke="#5c6b64" stroke-width="1.5"/></g>'; }).join('');
  var h = ''; for (var i=0;i<n;i++) h += '<g><rect x="'+(8+19*i)+'" y="13" width="17" height="17" rx="1.5" fill="'+(i%2?'#c98a4b':'#dba062')+'"/><path d="M'+(8+19*i)+' 13h17v4h-17z" fill="#eec08a"/><path d="M'+(14.5+19*i)+' 13h4v7h-4z" fill="#a8672c"/></g>';
  q('boxes').innerHTML = h; q('cover').style.transformOrigin = '45px 44px'; q('cover').style.transform = 'scaleY(.45)'; q('logo').style.opacity = 0;
  var bx = [].slice.call(q('boxes').children); bx.forEach(function(b){ b.style.transform = 'translateY(-70px)'; });
  function mv(el, fr, ms, ea, de){ return el.animate(fr, {duration:quieto?1:ms, delay:quieto?0:(de||0), easing:ea||'ease-out', fill:'both'}).finished; }
  function X(x){ return {transform:'translateX('+x+'px)'}; }
  function gira(g, ms, ea){ [].forEach.call(q('wheels').children, function(w){ mv(w, [{transform:'rotate(0deg)'},{transform:'rotate('+g+'deg)'}], ms, ea); }); }
  var boton = '<a class="btn wa cx-wa" id="k-wa" target="_blank" rel="noopener">'+IC.wa+'Abrir WhatsApp</a>';
  function ponUrl(){ var a = pie.querySelector('#k-wa'); if (a) a.href = url; }
  function senal(){
    if (navigator.onLine !== false) return Promise.resolve();
    kb.classList.add('wait'); msg.textContent = 'Sin señal'; fin.hidden = false; fin.classList.add('w');
    fin.innerHTML = '<b>Pedido guardado, sin enviar</b><span>El camión parte cuando vuelva la señal. Tu pedido queda guardado en este teléfono.</span>'+boton; ponUrl();
    return new Promise(function(r){ window.addEventListener('online', function(){ fin.innerHTML = ''; kb.classList.remove('wait'); fin.hidden = true; fin.classList.remove('w'); msg.textContent = ''; r(); }, {once:true}); });
  }
  /* Si el teléfono congela la animación (pantalla apagada, ahorro de energía), igual se llega al final */
  var paso = function(p, ms){ return Promise.race([p, new Promise(function(r){ setTimeout(r, ms); })]); };
  var ent = 'cubic-bezier(.2,.7,.3,1)', sal = 'cubic-bezier(.6,0,.9,.6)';
  gira(540, 420, ent);
  paso(mv(svg, [X(-150),X(14)], 420, ent), 1200).then(function(){
    return paso(Promise.all(bx.map(function(b,i){ return mv(b, [{transform:'translateY(-70px)'},{transform:'translateY(0)',offset:.75},{transform:'translateY(-3px)',offset:.88},{transform:'translateY(0)'}], 250, 'ease-in', i*85); })), 1400);
  }).then(function(){ mv(q('logo'), [{opacity:0},{opacity:1}], 140, 'ease-out', 90); return paso(mv(q('cover'), [{transform:'scaleY(.45)'},{transform:'scaleY(1)'}], 170), 900); })
  .then(function(){ if (vivo()) return senal(); })
  .then(function(){ if (!vivo()) return; msg.textContent = ''; gira(1080, 520, sal); return paso(mv(svg, [X(14),{transform:'translateX(6px)',offset:.18},X(kb.clientWidth+30)], 520, sal), 1400); })
  .then(function(){
    if (!vivo()) return;   /* cerró el carrito: no se abre WhatsApp */
    pie.innerHTML = '<div role="status" class="k-fin"><b>✓ Pedido listo</b><span>Falta un paso: toca <b style="font-size:inherit;color:inherit">enviar</b> dentro de WhatsApp.</span></div>'+boton+'<button class="btn" data-cx="k-volver">Volver al pedido</button>';
    ponUrl(); pie.querySelector('[data-cx="k-volver"]').onclick = function(e){ e.stopPropagation(); abrir(2); };
    /* En iPhone, WhatsApp solo se abre directo desde un toque: ahí se usa el botón. En los demás se abre solo. */
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)) location.href = url;
  }).catch(function(){ location.href = url; });
}
/* ---------- Visor de fotos ---------- */
var VZ = null;
function vzLista(){ var l = []; [].forEach.call(document.querySelectorAll('#grid .card'), function(el){ var s = el.getAttribute('data-s'); if (P[s] && P[s].i && l.indexOf(s)<0) l.push(s); }); return l; }
function vzAbrir(s){ var l = vzLista(); if (l.indexOf(s)<0) l = [s]; VZ = {l:l, i:l.indexOf(s), z:1, x:0, y:0}; if (!history.state || !history.state.vz) history.pushState({vz:1}, ''); vzPintar(); document.body.style.overflow = 'hidden'; }
function vzCerrar(desdeAtras){ var el = $('#vz'); if (el) el.remove(); VZ = null; document.body.style.overflow = ''; if (!desdeAtras && history.state && history.state.vz) history.back(); }
function vzPrecio(p){ var a = ahorro(p); return '<div class="vz-pr">'+(p.o?'<span class="pct">'+esc(p.o)+'</span>':'')+'<b class="'+(esOf(p)?'of':'')+'">'+clp(p.p)+' <small style="font-size:13px;font-weight:500;color:#8C97AA">c/u</small></b>'+(p.l?'<s>Antes '+clp(p.l)+'</s>':'')+(a?'<span class="ah">Ahorras '+clp(a)+' c/u</span>':'')+(p.pm?'<span class="ah" style="background:#3A1F0B;color:#FDBA74">'+esc(p.pm)+'</span>':'')+(p.x>1&&p.v!=='u'?'<span style="color:#B8C2D3;font-size:13px">'+envN(p)+' x'+p.x+': <b style="font-size:14px;color:#fff">'+clp(p.x*p.p)+'</b></span>':'')+'</div>'; }
function vzPintar(){
  if (!VZ) return; var s = VZ.l[VZ.i], p = P[s], c = C[s]||0, m = md(p), el = $('#vz');
  if (!el){ el = document.createElement('div'); el.id = 'vz'; el.className = 'vz'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Foto del producto'); document.body.appendChild(el); vzGestos(el); }
  el.innerHTML = '<div class="vz-top"><span>'+(VZ.l.length>1?(VZ.i+1)+' / '+VZ.l.length:'')+'</span><button class="vz-x" data-vz="x" aria-label="Cerrar">×</button></div>'+
    '<div class="vz-st">'+(p.i?'<img src="'+p.i+'" alt="'+esc(p.d)+'" draggable="false">':'<span class="sin">Sin foto</span>')+
    (VZ.l.length>1?'<button class="vz-nav a" data-vz="-1" aria-label="Anterior">‹</button><button class="vz-nav s" data-vz="1" aria-label="Siguiente">›</button>':'')+
    '<div class="vz-hint">Pellizca o toca dos veces para acercar'+(VZ.l.length>1?' · desliza para ver otro':'')+'</div></div>'+
    '<div class="vz-in" data-s="'+esc(s)+'"><div class="d">'+esc(p.d)+'</div><div class="sku">SKU '+esc(p.s)+'</div>'+vzPrecio(p)+
    (c?'<div class="step"><button data-vq="-1" aria-label="Quitar uno">−</button><b>'+c+' '+(m==='d'?(p.e==='c'?(c===1?'caja':'cajas'):p.e==='t'?(c===1?'tira':'tiras'):'disp'):'un')+'</b><button data-vq="1" aria-label="Agregar uno">+</button></div>':'<button class="add" data-vq="1">'+(p.a?'Pedir igual':'Agregar al pedido')+'</button>')+'</div>';
  VZ.z = 1; VZ.x = 0; VZ.y = 0; vzAplicar();
  setTimeout(function(){ var h = el.querySelector('.vz-hint'); if (h) h.style.opacity = '0'; }, 2200);
}
function vzImg(){ return document.querySelector('#vz .vz-st img'); }
function vzAplicar(anim){ var im = vzImg(); if (!im) return; im.style.transition = anim ? 'transform .22s ease-out' : 'none'; im.style.transform = 'translate('+VZ.x+'px,'+VZ.y+'px) scale('+VZ.z+')'; }
function vzLimitar(){ var im = vzImg(); if (!im) return; var w = im.offsetWidth, h = im.offsetHeight; if (VZ.z<=1){ VZ.z = 1; VZ.x = 0; VZ.y = 0; return; } VZ.z = Math.min(VZ.z, 4); var mx = 0, my = 0, minx = w - w*VZ.z, miny = h - h*VZ.z; VZ.x = Math.min(mx, Math.max(minx, VZ.x)); VZ.y = Math.min(my, Math.max(miny, VZ.y)); }
function vzZoomEn(cx, cy, z){ var im = vzImg(); if (!im) return; var r = im.getBoundingClientRect(), px = (cx - r.left)/VZ.z, py = (cy - r.top)/VZ.z; VZ.x = VZ.x + px*VZ.z - px*z; VZ.y = VZ.y + py*VZ.z - py*z; VZ.z = z; }
function vzIr(d){ if (!VZ || VZ.l.length<2) return; VZ.i = (VZ.i + d + VZ.l.length) % VZ.l.length; vzPintar(); }
function vzGestos(el){
  var t0 = null, pin = null, ult = 0, mov = false;
  el.addEventListener('touchstart', function(e){
    if (!e.target.closest('.vz-st')) return;
    if (e.touches.length===2){ var a = e.touches[0], b = e.touches[1]; pin = {d:Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY), z:VZ.z, cx:(a.clientX+b.clientX)/2, cy:(a.clientY+b.clientY)/2, x:VZ.x, y:VZ.y}; t0 = null; return; }
    var q = e.touches[0]; t0 = {x:q.clientX, y:q.clientY, vx:VZ.x, vy:VZ.y, t:Date.now()}; mov = false;
  }, {passive:true});
  el.addEventListener('touchmove', function(e){
    if (!VZ) return;
    if (pin && e.touches.length===2){ e.preventDefault(); var a = e.touches[0], b = e.touches[1], d = Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY); VZ.z = pin.z; VZ.x = pin.x; VZ.y = pin.y; vzZoomEn(pin.cx, pin.cy, Math.max(1, Math.min(4, pin.z*d/pin.d))); vzAplicar(); return; }
    if (!t0) return; var q = e.touches[0], dx = q.clientX - t0.x, dy = q.clientY - t0.y; if (Math.abs(dx)+Math.abs(dy) > 8) mov = true;
    if (VZ.z>1){ e.preventDefault(); VZ.x = t0.vx + dx; VZ.y = t0.vy + dy; vzLimitar(); vzAplicar(); }
    else { var im = vzImg(); if (im){ im.style.transition = 'none'; im.style.transform = Math.abs(dy)>Math.abs(dx) && dy>0 ? 'translateY('+dy+'px)' : 'translateX('+dx+'px)'; el.style.background = Math.abs(dy)>Math.abs(dx) && dy>0 ? 'rgba(7,11,18,'+Math.max(.45, 1 - dy/500)+')' : ''; } }
  }, {passive:false});
  el.addEventListener('touchend', function(e){
    if (!VZ) return;
    if (pin){ if (e.touches.length<2){ pin = null; vzLimitar(); vzAplicar(true); } return; }
    if (!t0) return; var q = e.changedTouches[0], dx = q.clientX - t0.x, dy = q.clientY - t0.y, ahora = Date.now();
    if (!mov && e.target.closest('.vz-st img')){ if (ahora - ult < 300){ if (VZ.z>1){ VZ.z = 1; VZ.x = 0; VZ.y = 0; } else vzZoomEn(q.clientX, q.clientY, 2.5); vzLimitar(); vzAplicar(true); ult = 0; } else ult = ahora; t0 = null; return; }
    if (VZ.z<=1){ el.style.background = '';
      if (dy > 110 && Math.abs(dy) > Math.abs(dx)) { t0 = null; return vzCerrar(); }
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) { t0 = null; return vzIr(dx<0 ? 1 : -1); }
      vzAplicar(true); }
    t0 = null;
  });
  el.addEventListener('wheel', function(e){ if (!VZ || !e.target.closest('.vz-st')) return; e.preventDefault(); vzZoomEn(e.clientX, e.clientY, Math.max(1, Math.min(4, VZ.z * (e.deltaY<0 ? 1.15 : 0.87)))); vzLimitar(); vzAplicar(); }, {passive:false});
  el.addEventListener('dblclick', function(e){ if (!e.target.closest('.vz-st img')) return; if (VZ.z>1){ VZ.z = 1; VZ.x = 0; VZ.y = 0; } else vzZoomEn(e.clientX, e.clientY, 2.5); vzLimitar(); vzAplicar(true); });
  el.addEventListener('click', function(e){
    var b = e.target.closest('[data-vz],[data-vq]');
    if (!b){ if (e.target===el || e.target.classList.contains('vz-st')) vzCerrar(); return; }
    e.stopPropagation();
    if (b.getAttribute('data-vz')==='x') return vzCerrar();
    if (b.hasAttribute('data-vz')) return vzIr(+b.getAttribute('data-vz'));
    var s = VZ.l[VZ.i]; cambiar(s, +b.getAttribute('data-vq')); var info = el.querySelector('.vz-in'); var z = {z:VZ.z, x:VZ.x, y:VZ.y}; vzPintar(); VZ.z = z.z; VZ.x = z.x; VZ.y = z.y; vzAplicar();
  });
}
window.addEventListener('popstate', function(){ if (VZ) return vzCerrar(true); var sh = $('#sheet'); if (sh && !sh.hidden) cerrar(true); });
document.addEventListener('keydown', function(e){ if (!VZ) return; if (e.key==='Escape') vzCerrar(); else if (e.key==='ArrowRight') vzIr(1); else if (e.key==='ArrowLeft') vzIr(-1); });
document.addEventListener('click', function(e){ var im = e.target.closest('.card .ph img'); if (!im || VZ) return; var card = im.closest('.card'); e.stopPropagation(); vzAbrir(card.getAttribute('data-s')); }, true);

if (vencido()){ var av = document.createElement('p'); av.className = 'venc'; av.setAttribute('role','note'); av.innerHTML = '<b>Precios por confirmar.</b> Este catálogo valía hasta el '+esc(D.vence)+'. Haz tu pedido igual y tu vendedor te confirma los precios.'; var top0 = document.querySelector('header.top'); if (top0) top0.insertAdjacentElement('afterend', av); }
pintar();
})();
`;
function htmlCatalogo(o){
  const u = yo() || {}, e = DB.empresa || {}, c = o.clienteId ? cli(o.clienteId) : null, vid = DB.actual;
  const st = DB.stock[vid] || {};
  const prods = DB.productos.filter(p=>p.precio>0).filter(p=>!o.soloFoto || FP[p.sku]).filter(p=>catFiltra(p, o)).map(p=>{
    const pc = precioCliente(p, c?.id), ag = (st[p.sku]?.fisico ?? 0) <= 0 ? ((st[p.sku]?.transito ?? 0) > 0 ? 2 : 1) : 0;
    return {p, pc, ag};
  }).filter(x=>!(o.ocultarAg && x.ag));
  const ordC = categoriasProd().map(c=>c[0]);
  prods.sort((a,b)=>(ordC.indexOf(catDe(a.p))-ordC.indexOf(catDe(b.p))) || bFam(a.p,b.p) || (a.ag-b.ag) || (!!FP[b.p.sku] - !!FP[a.p.sku]) || a.p.desc.localeCompare(b.p.desc,'es'));
  const nCat = {}; prods.forEach(({p})=>{ const c = catDe(p); nCat[c] = (nCat[c]||0)+1; });
  const datos = {
    id: (c?.codigo||'gen')+'_'+hoy(), emp: e.razon||'', wa: o.wa, app: APP_URL, ta: o.txtAg||'Producto en tránsito a la sucursal', iva: preciosConIva(), vence: fechaDMA(o.vence),
    cli: c ? {n:c.nombre, c:c.codigo||'', r:c.rut||'', d:[c.dir,c.comuna].filter(Boolean).join(', ')} : null,
    p: prods.map(({p,pc,ag})=>{ const ref = pc.tipo!=='lista' && p.precio>pc.precio ? p.precio : 0;
      return {s:p.sku, d:p.desc, c:catDe(p), f:famDe(p), p:pc.precio, l:ref, x:Math.max(1,Number(p.disp)||1), e:envDe(p)==='caja'?'c':envDe(p)==='tira'?'t':'d', v:ventaDe(p)==='unidad'?'u':ventaDe(p)==='envase'?'e':undefined, i:o.fotos!==false ? (FP[p.sku]||'') : '', a:ag||0, pm:[p.promo?'Lleva '+p.promo.n+' paga '+p.promo.m:'', volTxt(p)].filter(Boolean).join(' · ')||undefined, o: ref ? (pc.tipo==='especial'?'Precio especial':'−'+pctTxt(pctDesc(ref,pc.precio))) : ''}; })
  };
  const OFM = o.modo==='ofertas';
  if (OFM){ datos.p.sort((a,b)=>{ const ia = ofertaInfo(prod(a.s), c?.id), ib = ofertaInfo(prod(b.s), c?.id); return ib.ahorroPct-ia.ahorroPct || a.d.localeCompare(b.d,'es'); }); }
  const titulo = OFM ? (o.ofTitulo||'Ofertas')+' · '+(e.razon||'') : 'Catálogo de productos'+(e.razon?' · '+e.razon:'');
  /* 2.157: vista previa al compartir el enlace (WhatsApp, Facebook): título, descripción e imagen */
  const nOfH = datos.p.filter(x=>(x.o||x.pm)&&!x.a).length, urlCat = (typeof catWebUrl==='function' ? catWebUrl() : '');
  const desc = datos.p.length+' productos'+(nOfH?' · '+nOfH+' ofertas':'')+' · precios válidos hasta el '+datos.vence+'. Arma tu pedido y envíalo por WhatsApp.';
  const ogImg = /^https:\/\//.test(urlCat) ? urlCat.replace(/catalogo\/?$/, '')+'catalogo-og.jpg' : '';
  const meta = '<meta name="description" content="'+esc(desc)+'"><meta name="theme-color" content="#0B4A39"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(titulo)+'"><meta property="og:description" content="'+esc(desc)+'">'+(urlCat?'<meta property="og:url" content="'+esc(urlCat)+'">':'')+(ogImg?'<meta property="og:image" content="'+esc(ogImg)+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">':'');
  const conOf = datos.p.some(x=>(x.o||x.pm)&&!x.a);
  const maxAh = OFM ? Math.max(0, ...prods.map(x=>ofertaInfo(x.p, c?.id).ahorroPct)) : 0, dRest = Math.round((Date.parse(o.vence+'T12:00:00')-Date.parse(hoy()+'T12:00:00'))/DIA_MS);
  const json = JSON.stringify(datos).replace(/</g,'\\u003c');
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>'+esc(titulo)+'</title>'+meta+'<style>'+CAT_CSS+'</style></head><body'+(OFM?' class="ofm"':'')+'>'+
    (OFM ? '<header class="top ofh"><small>🔥 Catálogo de ofertas'+(u.ruta?' · Ruta '+esc(u.ruta):'')+'</small><h1>'+esc(o.ofTitulo||'Ofertas')+'</h1><p class="ofe">'+esc(e.razon||'')+'</p>'+
      '<div class="ofk"><div><b>'+datos.p.length+'</b><span>ofertas</span></div>'+(maxAh?'<div><b>−'+maxAh+'%</b><span>ahorro máximo</span></div>':'')+'<div class="'+(dRest<=2?'urg':'')+'"><b>'+(dRest<=0?'Hoy':dRest===1?'1 día':dRest+' días')+'</b><span>'+(dRest<=0?'último día':'quedan · hasta '+esc(fechaDMA(o.vence)))+'</span></div></div>'
    : '<header class="top"><small>Catálogo de productos'+(u.ruta?' · Ruta '+esc(u.ruta):'')+'</small><h1>'+esc(e.razon||'Nuestros productos')+'</h1>')+
    '<p>'+[u.nombre?'Vendedor: '+esc(u.nombre):'', OFM?'':'Precios válidos hasta el '+esc(fechaDMA(o.vence))].filter(Boolean).join(' · ')+'</p>'+
    (o.mensaje||c ? '<p class="saludo">'+(c?'Hola <b>'+esc(c.nombre)+'</b>. ':'')+esc(o.mensaje||'')+'</p>' : '')+'</header>'+
    '<div class="bar"><input id="q" type="search" placeholder="Buscar producto o SKU" aria-label="Buscar producto"><div class="chips"><button class="chip" data-f="">Todos · '+datos.p.length+'</button>'+(conOf?'<button class="chip chof" data-f="of">Ofertas<span class="n">'+datos.p.filter(x=>(x.o||x.pm)&&!x.a).length+'</span></button>':'')+'<button class="chip" data-f="car">En mi pedido</button></div>'+
      (Object.keys(nCat).length>1 ? '<div class="chips">'+ordC.filter(c=>nCat[c]).map(c=>'<button class="chip" data-c="'+esc(c)+'">'+esc(c)+' · '+nCat[c]+'</button>').join('')+'</div><div class="chips" id="fams" hidden></div>' : '')+'</div>'+
    '<main id="grid" class="grid"></main><p class="pie">Elige productos con «Agregar» y envía tu pedido por WhatsApp. '+(datos.iva?'Precios con IVA incluido.':'Precios netos.')+'<br>Generado el '+fechaHoraCorta(new Date())+'</p>'+
    '<div class="cart"><button id="ver" type="button" disabled></button></div><div id="sheet" class="sheet" hidden></div>'+
    '<script type="application/json" id="datos">'+json+'<\/script><script>'+(document.getElementById('qrgen-src')?.textContent||'')+'<\/script><script>'+CAT_JS+'<\/script></body></html>';
}
