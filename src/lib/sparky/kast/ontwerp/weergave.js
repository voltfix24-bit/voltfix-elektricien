export const css = ":host{--ink:#1d1538;--plum:#382078;--violet:#4926a6;--purple:#6644c1;--hint:#605979;--line:#e6e2f0;--soft:#f4f2fb;--cream:#fff2c8;--sun:#ffda61;--lav:#e8e4fa;--white:#fff;--shadow:0 12px 40px #2c166a0c,0 2px 6px #37206105;color:var(--ink);font:16px/1.4 var(--sparky-font, \"DM Sans\", \"Plus Jakarta Sans\", system-ui, sans-serif);font-synthesis:none;background:var(--lav);-webkit-font-smoothing:antialiased}\n" +
  "*{box-sizing:border-box}\n" +
  "#screen{margin:0;min-height:100vh;background:radial-gradient(ellipse at 30% 43%,#f1eefd 0,#e8e4fa 55%,#e0dbf5 100%);background-attachment:fixed}\n" +
  "button,input,select,textarea{font:inherit;color:inherit}\n" +
  "button{border:0;cursor:pointer;background:transparent;display:inline-flex;align-items:center;justify-content:center;gap:8px;line-height:1.2;font-weight:700;padding:0;transition:background .16s,box-shadow .16s,color .16s,transform .15s;border-radius:12px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}\n" +
  "button:active:not(:disabled){transform:scale(.965)}\n" +
  "button:disabled{opacity:.42;cursor:default}\n" +
  "button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid #6d47d0;outline-offset:3px}\n" +
  "h1,h2,h3,p{margin:0}h1{font:400 clamp(2rem,3.3vw,2.875rem)/1.08 var(--sparky-kop, \"Newsreader\", Georgia, serif);letter-spacing:-.04em}\n" +
  "h2{font-size:clamp(1.5rem,2vw,1.8rem);line-height:1.16;letter-spacing:-.04em}h3{font-size:1.08rem;line-height:1.3;letter-spacing:-.026em}\n" +
  "p{color:var(--hint)}.icon{flex-shrink:0;vertical-align:middle}svg{display:block;overflow:visible}\n" +
  ".top,main{width:min(1190px,92%);margin:0 auto}\n" +
  ".top{display:flex;align-items:center;justify-content:space-between;padding:clamp(18px,3vh,34px) 0}\n" +
  ".brand{width:136px;display:block}\n" +
  "nav,.row,.actions{display:flex;align-items:center;gap:10px}\n" +
  ".btn,.soft,.gold,.primary,.plain,.remove{padding:0 19px;min-height:46px;font-size:.965rem;border-radius:100px}\n" +
  ".gold{background:var(--sun);color:var(--ink)}\n" +
  ".primary{background:var(--ink);color:white}.soft{background:var(--soft);color:var(--plum)}\n" +
  ".plain{padding-inline:13px;font-size:.925rem}.remove{color:#ae2148;background:#ffeff4}\n" +
  ".top .gold{box-shadow:0 2px 0 #eab74147;padding:0 22px;min-height:44px}\n" +
  ".top .plain{color:#332653;min-height:44px}\n" +
  ".round{border-radius:100%;width:44px;height:44px;flex-shrink:0}\n" +
  "main{display:grid;grid-template-columns:1fr minmax(475px, .99fr);gap:clamp(24px,4.7vw,72px);align-items:start;padding-top:clamp(4px,1.4vh,18px)}\n" +
  ".studio{display:flex;flex-direction:column;align-items:stretch;min-width:0;position:sticky;top:15px;align-self:start;padding:9px 0 0}\n" +
  ".boardHead{text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px}\n" +
  ".phase,.modes,.seg{display:flex;gap:3px;padding:4px;border-radius:100px;background:#d9d3ef}\n" +
  ".phase{background:#ffffffa8;box-shadow:0 2px 8px #2b195107}\n" +
  ".phase button{min-height:38px;border-radius:100px;min-width:108px;padding:0 14px;font-size:.955rem;color:#61577e}\n" +
  ".phase button[aria-pressed=true]{background:var(--ink);color:white}\n" +
  ".stage{display:grid;place-items:center;position:relative;isolation:isolate;width:100%;height:clamp(340px,48vh,470px)}\n" +
  ".stage:before{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(#6551a038 1px,transparent 1.3px) center/18px 18px;mask-image:radial-gradient(ellipse 65% 60% at 50% 50%,#000 34%,transparent 90%)}\n" +
  ".casewrap{display:flex;align-items:center;justify-content:center;position:relative;height:88%;width:max-content;max-width:calc(100% - 155px)}\n" +
  ".board{height:100%;width:auto;max-width:100%;filter:drop-shadow(0 13px 10px #22114825) drop-shadow(0 3px 2px #190e3914);overflow:visible;user-select:none;transition:width .2s}\n" +
  ".svgbtn{cursor:pointer;outline:none}\n" +
  ".svgbtn:focus-visible rect:last-child,.svgbtn:hover rect:last-child{stroke:#ffcf32;stroke-width:1;fill:#ffd856;fill-opacity:.22}\n" +
  ".flare{animation:flare 1.55s ease both;pointer-events:none}\n" +
  "@keyframes flare{0%{opacity:0}15%,69%{opacity:1}100%{opacity:0}}\n" +
  ".zoom{position:absolute;left:6.5%;top:12%;color:var(--plum);background:#ffffffba;box-shadow:0 3px 9px #24135209;width:44px;height:44px}\n" +
  ".rocker{display:flex;flex-direction:column;align-items:center;border-radius:32px;background:white;box-shadow:0 6px 18px #41298013;position:absolute;left:calc(100% + clamp(17px,2.7vw,43px));top:43%;transform:translateY(-50%);padding:7px;gap:10px;width:62px}\n" +
  ".rocker button{height:46px;width:46px;border-radius:50%;background:var(--soft)}\n" +
  ".rocker button:first-child{background:var(--sun)}.rocker .number{font-size:1.5rem;line-height:1.12;font-weight:700;text-align:center;letter-spacing:-.035em}\n" +
  ".number small{display:block;font-weight:400;font-size:.775rem;color:var(--hint);letter-spacing:-.03em}\n" +
  "#space{width:min(100%,440px);margin:0 auto}\n" +
  ".gauge{width:100%;display:block;text-align:left;padding:5px 1px;min-height:44px}\n" +
  ".meter-label{display:flex;justify-content:space-between;align-items:center;width:100%;font-size:.98rem;letter-spacing:-.02em}\n" +
  ".meter-label i{display:flex;align-items:center;gap:6px;font-style:normal}.meter-label b{color:#51476e;font-size:.9rem;font-weight:600;white-space:nowrap}\n" +
  ".track{display:flex;gap:2px;height:9px;margin-top:9px;width:100%}\n" +
  ".track span{background:#ccc5e4;border-radius:3px;flex:1;min-width:2px}\n" +
  ".track .occupied{background:#6442b7}.track .reserved{background:repeating-linear-gradient(45deg,#997bdc,#997bdc 2px,#e6defa 2px,#e6defa 4px)}\n" +
  ".hasExt .track{gap:1px;border-radius:99px;overflow:hidden;height:8px}\n" +
  ".hasExt .track span{border-radius:0;min-width:1px}\n" +
  ".extraRow{display:flex;align-items:center;justify-content:center;margin-top:11px;gap:8px;flex-wrap:wrap}\n" +
  ".extraRow .plain{color:var(--violet);min-height:44px;font-size:.935rem}\n" +
  ".extraRow small{font-size:.8125rem;color:var(--hint)}\n" +
  ".location,.location button{display:inline-flex;align-items:center}.location{background:#ffffff9c;border-radius:99px;padding:3px}.location button{border-radius:99px;min-height:38px;padding:0 14px;font-size:.875rem}\n" +
  ".location button.on{background:var(--ink);color:white}\n" +
  ".panel{padding:clamp(20px,2.1vw,28px);background:white;box-shadow:var(--shadow);border-radius:30px}\n" +
  ".modes{background:#f0eef7;display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:4px}\n" +
  ".modes button,.seg button{border-radius:100px;font-size:.965rem;padding:0 8px;min-height:44px;color:var(--hint)}\n" +
  ".modes button[aria-pressed=true],.seg button[aria-pressed=true]{background:white;box-shadow:0 2px 5px #25194512;color:var(--violet)}\n" +
  ".heading{padding:clamp(14px,2.1vh,22px) 0 14px}\n" +
  ".heading p{margin-top:5px;font-size:.95rem;line-height:1.4;letter-spacing:-.015em}\n" +
  ".tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}\n" +
  ".tile{position:relative;flex-direction:column;min-width:0;gap:7px;background:#f6f4fb;border-radius:17px;border:1.5px solid #f0edf8;min-height:clamp(104px,12.5vh,126px);padding:14px 0 10px;letter-spacing:-.02em;font-size:.94rem}\n" +
  ".appliance{width:clamp(58px,5.2vw,74px);height:auto;transition:transform .19s;filter:drop-shadow(0 2px 0 #2615450b)}\n" +
  ".corner{position:absolute;display:grid;place-items:center;right:9px;top:9px;color:var(--purple);width:20px;height:20px;border-radius:50%;background:#e8e3f6;font-size:.81rem}\n" +
  ".tile.chosen{border-color:#7953c9;background:#f2ecff}.chosen .corner{background:var(--violet);color:white}\n" +
  ".hint{display:flex;align-items:center;gap:11px;margin-top:16px;color:var(--hint);font-size:.9rem;line-height:1.38;letter-spacing:-.008em}\n" +
  ".hint .bulb{background:var(--cream);border-radius:50%;display:grid;place-items:center;min-width:37px;height:37px;color:var(--plum)}\n" +
  "#foot{font-size:.86rem;text-align:center;max-width:850px;padding:20px 24px 26px;margin:auto;color:var(--hint)}\n" +
  ".modlist{display:flex;flex-direction:column}\n" +
  ".modrow{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--line)}\n" +
  ".partbg{display:grid;place-items:center;width:50px;height:42px;border-radius:10px;background:var(--soft);flex-shrink:0}\n" +
  ".part{filter:drop-shadow(0 1px 1px #11093633)}\n" +
  ".modtxt{display:flex;align-items:flex-start;flex-direction:column;gap:3px;text-align:left;letter-spacing:-.02em;font-size:.98rem;flex:1;min-width:0;overflow-wrap:anywhere;border-radius:4px}\n" +
  ".modtxt span{display:inline-flex;align-items:center;gap:5px}.modtxt .icon{color:#786f95}.sub,.modtxt small{font-size:.825rem;font-weight:400;color:var(--hint);letter-spacing:0}\n" +
  ".step,.step button{display:flex;align-items:center;flex-shrink:0}\n" +
  ".step button{width:40px;height:40px;border-radius:50%;background:var(--soft);color:var(--violet)}\n" +
  ".step button:last-child{background:#eae5fd}\n" +
  ".step b{font-size:1.05rem;width:30px;text-align:center;font-variant-numeric:tabular-nums}\n" +
  ".step .muted{opacity:.4}\n" +
  "#controls .hint.warn{background:var(--cream);border-radius:14px;padding:12px}\n" +
  ".devices{margin-top:16px}.devices .modrow:last-child{padding-bottom:0}\n" +
  "#toast{position:fixed;top:64px;left:50%;transform:translate(-50%,-10px);background:#211739;color:#fff;padding:11px 17px;border-radius:16px;box-shadow:0 12px 30px #1d124538;font-size:.9rem;font-weight:600;pointer-events:none;opacity:0;transition:.18s;z-index:20;width:max-content;max-width:92vw;text-align:center}\n" +
  "#toast.shown{opacity:1;transform:translate(-50%,0)}\n" +
  "#stickyCta{display:none}\n" +
  "dialog{border:none;border-radius:26px;width:min(510px,95vw);max-width:100vw;padding:0;max-height:92dvh;color:var(--ink);box-shadow:0 24px 100px #1d124533;overscroll-behavior:contain}\n" +
  "dialog::backdrop{background:#20163155;backdrop-filter:blur(4px)}\n" +
  "#screen:has(dialog[open]){overflow:hidden}\n" +
  "dialog[open]{animation:popup .15s ease-out}\n" +
  "@keyframes popup{from{transform:translateY(12px);opacity:.2}}\n" +
  ".dialogHead{display:flex;align-items:center;gap:12px;padding:22px 24px 10px;background:white;position:sticky;top:0;z-index:3}\n" +
  ".dialogHead h2{flex:1;font-size:1.5rem;overflow-wrap:anywhere}.dialogHead .round{background:var(--soft);width:44px;height:44px}\n" +
  ".dialogHead .appliance{width:48px}.body{padding:9px 24px 24px}\n" +
  ".body p{margin-bottom:13px}.body h3{margin:20px 0 10px}\n" +
  ".body .note{border-radius:14px;padding:15px 16px;background:var(--soft);font-size:.93rem;color:var(--hint);margin:16px 0 0}\n" +
  ".body .note.impact{background:var(--cream);color:var(--ink);line-height:1.4}\n" +
  ".actions{position:sticky;bottom:0;z-index:2;background:white;padding:12px 20px max(16px,env(safe-area-inset-bottom));border-top:1px solid var(--line)}\n" +
  ".actions button{flex:1;min-height:46px;white-space:nowrap}.actions .remove{flex:0;padding:0;width:46px;min-width:46px}.actions .soft:has(+ .gold){flex:0 0 auto;padding-inline:16px}\n" +
  ".field{display:block;font-size:.965rem;line-height:1.25;font-weight:700;margin:18px 0 8px}\n" +
  "input,textarea,select{width:100%;border:1px solid #d6cfea;background:white;padding:12px 14px;border-radius:12px;min-height:46px}\n" +
  "select{appearance:none;padding-right:39px;background:white url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%233f2d62' stroke-width='2'%3E%3Cpath d='M4 7l6 6 6-6'/%3E%3C/svg%3E\") right 13px center / 16px no-repeat}\n" +
  ".seg{background:var(--soft);border-radius:14px}\n" +
  ".seg button{font-size:.9rem;flex:1;min-height:44px;border-radius:11px}\n" +
  ".details{display:grid;gap:9px;grid-template-columns:1fr 1fr}\n" +
  ".details button{font-size:.93rem;justify-content:flex-start;background:var(--soft);min-height:53px;padding:8px 11px;text-align:left}\n" +
  ".details .appliance{width:37px}\n" +
  ".flexline{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-block:12px;border-bottom:1px solid var(--line);font-size:.97rem}\n" +
  ".flexline b{text-align:right;max-width:69%;overflow-wrap:anywhere}.flexline span{color:var(--hint)}\n" +
  ".body .caseLarge{height:min(50vh,420px);display:flex;justify-content:center;border-radius:14px;background:var(--soft);padding:14px;margin-bottom:16px}\n" +
  ".body .caseLarge .board{max-height:100%;max-width:100%}\n" +
  ".body .caseLarge.small{height:235px}\n" +
  ".body .summary{font-size:.94rem;line-height:1.5}\n" +
  ".summary .flexline{font-size:.905rem;padding-block:8px}\n" +
  ".body .modrow .plain{font-size:.9rem;color:var(--purple);padding:0 7px}.body .modrow button{min-height:44px}\n" +
  ".textbtn{border-radius:4px;color:var(--purple);min-height:40px;line-height:1.2;justify-content:flex-start;text-align:left}\n" +
  ".long{width:100%;margin-top:12px}\n" +
  ".body .swatch{display:flex;align-items:center;justify-content:center;gap:24px;padding:16px 18px;background:var(--soft);border-radius:13px;margin:6px 0 16px}\n" +
  ".swatch .part{height:55px;width:auto}.swatch b{display:block;font-size:1.1rem}\n" +
  "#aj{color:#952248}\n" +
  "#print{display:none}\n" +
  "@media (hover:hover){\n" +
  " .tile:hover{background:#f0ebff;border-color:#bcabeb}.tile:hover .appliance{transform:translateY(-3px)}\n" +
  " .soft:hover,.plain:hover,.round:hover,.step button:hover,.details button:hover{background:#e1dbf7}\n" +
  " .primary:hover{background:var(--violet)}.gold:hover,.rocker button:first-child:hover{background:#ffcb33}\n" +
  " .modtxt:hover,.textbtn:hover{text-decoration:underline}\n" +
  "}\n" +
  "@media(min-width:861px) and (max-width:1070px){\n" +
  " main{gap:26px;grid-template-columns:1fr 1.14fr}.panel{padding:20px}.tiles{gap:8px}.tile{font-size:.875rem}\n" +
  " .stage{height:390px}.rocker{left:calc(100% + 13px)}\n" +
  " .zoom{left:2%}.casewrap{max-width:calc(100% - 135px);left:-9px}\n" +
  " .modtxt{font-size:.95rem}.step button{width:38px;height:38px}.sub,.modtxt small{font-size:.815rem}\n" +
  " .partbg{width:45px}.modrow{gap:7px}.extraRow .plain{padding:0 6px}.location button{padding:0 9px}\n" +
  "}\n" +
  "@media(min-width:861px) and (max-height:820px){\n" +
  " .top{padding:14px 0}main{padding-top:0}.stage{height:clamp(320px,46vh,380px)}.panel{padding:18px 24px}\n" +
  " .heading{padding:12px 0}.heading h2{font-size:1.45rem}.boardHead{gap:12px}\n" +
  " .tile{min-height:96px;padding:10px 0 8px;gap:4px}.appliance{width:58px}\n" +
  " .hint{margin-top:12px}.modrow{padding-block:5px}.extraRow{margin-top:6px}\n" +
  " .studio{padding-top:2px}.tiles{gap:8px}#foot{padding:14px}\n" +
  "}\n" +
  "@media(max-width:860px){\n" +
  " #screen{background:#e8e4fa}\n" +
  " .top,main{width:min(100%,630px)}\n" +
  " .top{padding:10px 14px 6px;position:sticky;top:0;z-index:10;background:#e8e4faf0;backdrop-filter:blur(8px)}\n" +
  " .brand{width:110px}\n" +
  " nav{gap:4px}.top .gold{padding:0 15px;min-height:44px;font-size:.9rem}.top .plain{gap:5px;padding:0 10px;min-height:44px}\n" +
  " .top .resetBtn span{display:none}.top .resetBtn{width:44px;padding:0;background:#ffffffa8}\n" +
  " .top .round{background:#ffffffa8;width:44px;height:44px}\n" +
  " main{display:block;padding:0}\n" +
  " .studio{padding:6px 16px 8px;position:relative;top:0;background:#e8e4fa}\n" +
  " .boardHead{justify-content:space-between;flex-direction:row;gap:8px;width:100%;margin:auto;max-width:460px}\n" +
  " h1{font-size:clamp(1.4rem,5.6vw,1.9rem)}\n" +
  " .phase button{font-size:.87rem;min-width:66px;min-height:38px;padding:0 11px}\n" +
  " .stage{height:clamp(228px,32svh,320px);max-width:480px;margin:auto}\n" +
  " .stage:before{background-size:15px 15px}\n" +
  " .casewrap{height:91%;max-width:calc(100% - 119px)}\n" +
  " .zoom{left:2%;top:6%;width:44px;height:44px}\n" +
  " .rocker{left:calc(100% + 14px);width:54px;gap:6px;padding:5px}\n" +
  " .rocker button{height:44px;width:44px}.rocker .number{font-size:1.25rem}.number small{font-size:.74rem}\n" +
  " .stage.extended .casewrap{left:-10px}.stage.extended .rocker{left:calc(100% + 10px)}\n" +
  " .stage.extended .zoom{left:0;top:2%}\n" +
  " #space{max-width:450px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:12px}\n" +
  " .meter-label{font-size:.9rem;letter-spacing:-.02em;gap:6px}.meter-label i{gap:4px}.meter-label b{font-size:.84rem;display:inline!important}\n" +
  " .track{height:7px;gap:2px;margin-top:6px}.extraRow{margin-top:0;gap:3px}\n" +
  " .extraRow .plain{font-size:.87rem;padding:0 10px;gap:5px;min-height:44px;background:#ffffff8a}\n" +
  " #space.hasExt{gap:4px;grid-template-columns:1fr}\n" +
  " .hasExt .gauge{display:block;padding:2px 0}\n" +
  " .hasExt .meter-label{width:100%;white-space:nowrap;gap:6px}\n" +
  " .hasExt .track{margin-top:6px;height:8px}\n" +
  " .hasExt .extraRow{justify-content:space-between;margin-top:2px}\n" +
  " .hasExt .extraRow .plain{background:none;padding:0;font-size:.86rem}\n" +
  " .location button{padding:0 13px;min-height:38px}\n" +
  " .panel{border-radius:26px 26px 0 0;padding:16px 16px 20px;min-height:360px;overflow:clip;box-shadow:none}\n" +
  " .modes{padding:4px}.modes button{min-height:44px;font-size:.92rem;gap:6px}\n" +
  " .heading{padding:14px 0 11px}.heading h2{font-size:1.38rem}.heading p{font-size:.92rem;margin-top:4px}\n" +
  " .tiles{gap:8px}.tile{gap:4px;font-size:clamp(.82rem,3.5vw,.93rem);min-height:100px;padding:15px 2px 8px;border-radius:14px}\n" +
  " .appliance{width:58px}.corner{right:5px;top:5px;width:19px;height:19px}\n" +
  " .modrow{padding-block:9px;gap:8px}.step button{height:42px;width:42px}\n" +
  " .modtxt{font-size:.95rem}.partbg{width:44px}#foot{margin:0 auto;width:min(100%,630px);background:white;padding:4px 18px 20px;text-align:left;font-size:.82rem}\n" +
  " .hint{margin-top:14px}\n" +
  " #stickyCta{display:flex;align-items:center;justify-content:space-between;gap:10px;position:sticky;bottom:0;z-index:12;width:min(100%,630px);margin:0 auto;background:#fffffff5;backdrop-filter:blur(8px);border-top:1px solid var(--line);padding:10px 16px max(12px,env(safe-area-inset-bottom));box-shadow:0 -8px 24px #1d124514}\n" +
  " .stickyMeta{min-width:0;line-height:1.25}.stickyMeta strong{display:block;font-size:.92rem;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stickyMeta span{display:block;font-size:.79rem;color:var(--hint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n" +
  " #stickyCta .gold{flex:none;min-height:44px;padding:0 18px;font-size:.94rem;white-space:nowrap}\n" +
  " #toast{top:62px}\n" +
  "}\n" +
  "@media(max-width:550px){\n" +
  " dialog{width:100%;border-radius:24px 24px 0 0;max-height:92dvh;margin:auto 0 0}\n" +
  " .dialogHead{padding:18px 18px 9px}.body{padding:9px 18px 20px}.actions{padding:12px 18px max(16px,env(safe-area-inset-bottom))}\n" +
  " .dialogHead h2{font-size:1.34rem}.actions button{padding:0 13px;font-size:.94rem}\n" +
  " .extraRow small{font-size:.765rem}.extraRow .icon{width:17px}.gauge .icon{display:none}\n" +
  "}\n" +
  "@media(max-width:400px){\n" +
  " .boardHead h1{font-size:clamp(1.16rem,5.5vw,1.38rem)}\n" +
  " .phase button{min-width:58px;font-size:.83rem;padding:0 8px}.top{padding:8px 12px 5px}\n" +
  " .studio{padding:6px 12px 8px}#space{gap:8px}.extraRow .plain{padding:0 9px;font-size:.82rem}\n" +
  " .panel{padding:14px 12px 18px}.modrow{gap:6px}.partbg{width:38px;height:40px}\n" +
  " .modtxt{font-size:.9rem}.modtxt small{font-size:.79rem}.step button{width:40px;height:40px}.step b{width:26px}\n" +
  " .tile{font-size:clamp(.76rem,3.55vw,.88rem);min-height:94px}.tiles{gap:6px}.appliance{width:52px}\n" +
  " .modes button{gap:5px;padding:0 4px;font-size:.88rem}.hasExt .extraRow .plain{font-size:.81rem}\n" +
  " .location button{padding:0 10px;font-size:.82rem}\n" +
  "}\n" +
  "@media(max-width:356px){\n" +
  " .top .gold{padding:0 11px;font-size:.85rem}.brand{width:91px}\n" +
  " .extraRow small{display:none}.modtxt .icon{display:none}\n" +
  " .partbg{width:32px}.partbg svg{max-width:30px}\n" +
  " .boardHead{gap:4px}.stage{height:215px}\n" +
  "}\n" +
  "@media(max-height:650px) and (max-width:860px){.stage{height:215px}}\n" +
  "@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}\n" +
  ".actions .remove.wide{flex:1}\n" +
  ".place{color:var(--violet)!important}\n" +
  ".guidance{font-size:.875rem;line-height:1.35;color:var(--hint);margin-top:7px}\n" +
  ".guidance button{min-height:26px;text-decoration:underline;text-underline-offset:2px}\n" +
  "@media(max-width:860px){\n" +
  " #screen{scroll-padding-top:72px}\n" +
  " .modtxt span{flex-wrap:wrap;gap:3px}\n" +
  " .hasExt .extraRow{gap:4px}\n" +
  "}\n" +
  "@media(max-width:380px){\n" +
  " .extraRow small{font-size:.75rem}\n" +
  " .hasExt .extraRow .plain{gap:3px}\n" +
  " .hasExt .extraRow .icon{display:none}\n" +
  "}\n" +
  ".top .gold{white-space:nowrap;gap:7px}.top .gold>span::first-letter{text-transform:uppercase}\n" +
  ".quick{border-top:1px solid var(--line);border-radius:0;text-align:left;width:100%;padding:8px 0;justify-content:flex-start}\n" +
  ".quick .icon{margin-left:auto;color:var(--violet)}.quick small{display:block;color:var(--hint);margin-top:4px;font-weight:400;font-size:.84rem}\n" +
  "@media (hover:hover){.quick:hover{color:var(--purple)}}\n" +
  "@media(max-width:425px){\n" +
  " .top .gold{padding-inline:13px;font-size:.88rem}.top .gold .mine{display:none}\n" +
  " .top .brand{width:102px}.top nav{gap:4px}\n" +
  " .extraRow .plain{padding:0 10px}.meter-label{font-size:.86rem}\n" +
  " .hasExt .extraRow .plain{padding:0}\n" +
  "}\n" +
  "@media(max-width:375px){\n" +
  " .top .gold{font-size:.84rem;padding-inline:12px}\n" +
  " .top .brand{width:94px}\n" +
  " .extraRow .plain{font-size:.83rem}\n" +
  "}\n" +
  "@media(max-width:356px){\n" +
  " .top .brand{width:85px}.top .gold{padding-inline:10px;font-size:.83rem}\n" +
  " .extraRow .plain{font-size:.805rem;padding-inline:8px}.meter-label{font-size:.805rem}\n" +
  " .extraRow small{display:inline;font-size:.75rem}\n" +
  " .location button{padding-inline:8px;min-height:36px}\n" +
  " .hasExt .extraRow .plain{font-size:.77rem}\n" +
  "}\n" +
  "\n" +
  ".measure{grid-column:1/-1;display:flex;width:100%;margin:-4px auto 2px;min-height:36px;color:#56427e;font-weight:700;font-size:.86rem;gap:7px;letter-spacing:-.015em}\n" +
  ".measure:before,.measure:after{content:'';height:9px;width:25px;border-inline:1.6px solid currentColor;background:linear-gradient(currentColor,currentColor) center / 100% 1.5px no-repeat;opacity:.72}\n" +
  ".measure:hover{color:var(--violet)}\n" +
  ".body .caseLarge.measured,.technical{background-color:#efecfa;background-image:radial-gradient(#d5cbed 1px,transparent 1.2px);background-size:13px 13px}\n" +
  ".body .caseLarge.measured{height:clamp(235px,39dvh,354px);padding:13px;margin:0 0 8px}\n" +
  ".body .sizeNote{font-size:.84rem;margin:10px 0 14px}\n" +
  ".modInfo{display:flex;flex:1;align-items:center;text-align:left;gap:10px;min-width:0;min-height:46px}\n" +
  ".modInfo .modname{display:flex;flex-wrap:nowrap;gap:5px;width:100%;align-items:center}\n" +
  ".modInfo .modname b{min-width:0;overflow-wrap:anywhere;hyphens:manual}\n" +
  ".modInfo .icon{display:block;color:#73629f}\n" +
  ".modInfo:hover .partbg{background:#e8e2fa}\n" +
  "#modal:has(.technical) .dialogHead h2{font:400 clamp(1.38rem,6.6vw,1.98rem)/1.08 var(--sparky-kop, \"Newsreader\", Georgia, serif);letter-spacing:-.04em;min-width:0;text-wrap:balance;hyphens:auto}\n" +
  "#modal:has(.technical) .dialogHead{gap:7px;padding-bottom:5px}\n" +
  ".technical{position:relative;margin:0 0 14px;border-radius:20px;overflow:hidden}\n" +
  ".technical .detailSvg{margin:auto;display:block;width:100%;max-height:min(28dvh,248px);padding:5px 5px 0}\n" +
  ".technical .zoomUnit{filter:drop-shadow(0 1.5px 1.25px #21113f26)}\n" +
  ".technical .marked{stroke-width:2px;stroke:#ffcf32}\n" +
  ".technical figcaption{display:grid;gap:4px;padding:8px 10px 16px;text-align:center;background:linear-gradient(transparent,#efecfa 30%)}\n" +
  ".technical figcaption strong{font-size:clamp(1rem,3.8vw,1.14rem);letter-spacing:-.025em}\n" +
  ".technical figcaption span{color:#59497f;font-size:.96rem;font-variant-numeric:tabular-nums}\n" +
  ".usage{margin:0 0 13px}\n" +
  ".usage>strong{display:block;color:var(--hint);font-size:.85rem;font-weight:400;margin:0 0 6px}\n" +
  ".usedBy{display:flex;width:100%;text-align:left;gap:13px;border:1px solid var(--line);border-radius:16px;padding:9px 13px;margin-top:5px;line-height:1.25}\n" +
  ".usedBy>span:not(.usageIcon){flex:1;min-width:0;overflow-wrap:anywhere}\n" +
  ".usedBy .icon{color:var(--purple)}\n" +
  ".usageIcon{position:relative;display:block;width:44px;height:44px;overflow:hidden;flex-shrink:0}\n" +
  ".usageIcon img{position:absolute;width:200%;height:200%;max-width:none;top:0;left:0}\n" +
  ".usageIcon.ev img,.usageIcon.bell img{left:-100%}\n" +
  ".usageIcon.air img,.usageIcon.bell img{top:-100%}\n" +
  ".usedBy .appliance{width:44px;flex-shrink:0}\n" +
  ".usedBy small,.autoPart small{display:block;margin-top:3px;color:var(--hint);font-weight:400;font-size:.845rem}\n" +
  ".body .partHelp{font-size:.975rem;line-height:1.48}\n" +
  ".partMeta{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;font-size:.84rem;color:var(--hint);padding-top:12px;border-top:1px solid var(--line)}\n" +
  ".partMeta b{color:var(--ink)}.alsLink{min-height:38px;font-size:.9rem}\n" +
  ".autoPart{display:flex;align-items:center;gap:15px;margin-top:18px;border-radius:16px;background:var(--soft);padding:12px 16px;line-height:1.24}\n" +
  ".autoPart .part{width:42px;height:57px}\n" +
  "@media(max-width:860px){\n" +
  " #space{row-gap:0}.measure{margin:-4px auto 1px;min-height:36px;font-size:.81rem}\n" +
  " .modInfo{gap:8px}.modInfo .modname b{font-size:.94rem;letter-spacing:-.025em}\n" +
  " .modInfo .modname{gap:3px}\n" +
  " .technical figcaption{padding:6px 6px 13px}\n" +
  " .body:has(.technical){padding-bottom:16px}\n" +
  "}\n" +
  "@media(max-width:385px){\n" +
  " .modInfo{gap:6px}.modInfo .modname b{font-size:.88rem}\n" +
  " .measure:before,.measure:after{width:14px}\n" +
  " #modal:has(.technical) .dialogHead h2{font-size:1.36rem}\n" +
  "}\n" +
  "@media(max-width:345px){\n" +
  " .measure:before,.measure:after{display:none}\n" +
  "}\n" +
  "@media(max-width:860px) and (max-height:790px) {\n" +
  " .technical .detailSvg{max-height:23dvh}\n" +
  " .technical figcaption{padding:3px 6px 11px;gap:2px}\n" +
  " .body .partHelp{font-size:.94rem;line-height:1.4;margin-bottom:10px}\n" +
  " .partMeta{padding-top:9px}\n" +
  " .usage,.technical{margin-bottom:10px}\n" +
  " #modal:has(.technical) .actions{padding-top:10px;padding-bottom:max(12px,env(safe-area-inset-bottom))}\n" +
  " #modal:has(.technical) .dialogHead{padding-top:13px}\n" +
  "}\n" +
  "@media(max-width:370px){\n" +
  " #modal:has(.technical) .actions button{padding-inline:7px}\n" +
  "}\n" +
  ".from{margin-top:14px;padding:14px 16px;border-radius:16px;background:#fff6da}\n" +
  ".from strong{color:var(--ink);font-size:1.08rem}\n" +
  ".from p{font-size:.89rem;margin:4px 0 0;color:#594c2d;line-height:1.4}\n" +
  ".toHome{padding-left:0!important;min-width:max-content}\n" +
  "#controls>.gold{font-size:1rem;min-height:48px}\n" +
  ".canDrag svg.board{touch-action:none}.canDrag .board [data-do=piece]{touch-action:none;cursor:grab;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}\n" +
  ".canDrag .board.moving *{cursor:grabbing!important;pointer-events:none}\n" +
  ".dragTip{position:fixed;left:50%;transform:translateX(-50%);background:var(--ink);color:white;padding:10px 17px;border-radius:18px;font-size:.93rem;max-width:91vw;width:max-content;text-align:center;z-index:90;pointer-events:none}\n" +
  ".slots{margin:9px 0 17px}\n" +
  ".slots button{padding:0 13px;min-width:44px}\n" +
  ".slots{display:flex;flex-wrap:wrap;gap:7px}\n" +
  "#screen{position:fixed;inset:0;width:100vw;max-width:none;min-height:0;height:100dvh;max-height:100dvh;border:0;border-radius:0;padding:0;overscroll-behavior:contain;color:var(--ink);background-color:var(--lav);font:inherit;animation:none}\n" +
  "#screen:has(#modal[open]){overflow:hidden}\n" +
  "#screen::backdrop{background:var(--lav)}\n" +
  ".canDrag .board [data-do=piece] *{touch-action:none}\n" +
  "@media(max-width:860px){#advanced .top .toHome{font-size:.9rem;width:auto;padding:0 10px}}\n";
export const shell = "<div id=\"advanced\">\n  <header class=\"top\">\n    <button type=\"button\" class=\"plain toHome\" data-do=\"backPlan\" data-val=\"\">← Terug</button>\n    <nav id=\"toolbar\" aria-label=\"Ontwerp beheren\"></nav>\n  </header>\n  <main>\n    <section class=\"studio\" aria-label=\"Voorbeeld van je groepenkast\">\n      <div class=\"boardHead\">\n        <h1>Jouw groepenkast</h1>\n        <div id=\"phase\" class=\"phase\" role=\"group\" aria-label=\"Voorbeeld van de aansluiting\"></div>\n      </div>\n      <div id=\"stage\" class=\"stage\"></div>\n      <div id=\"space\"></div>\n    </section>\n    <section class=\"panel\" aria-label=\"Groepenkast samenstellen\" id=\"panel\">\n      <div class=\"modes\" id=\"modes\" role=\"group\" aria-label=\"Manier van samenstellen\"></div>\n      <div id=\"controls\"></div>\n    </section>\n  </main>\n  <div id=\"foot\">Dit is een voorbeeldindeling. Een elektricien controleert de aansluiting en de beveiliging.</div>\n  <div id=\"stickyCta\"></div>\n  </div><dialog id=\"modal\" aria-labelledby=\"modal-heading\"><div id=\"dialogContent\"></div></dialog>\n  <div role=\"status\" id=\"toast\" aria-live=\"polite\"></div>\n  ";
