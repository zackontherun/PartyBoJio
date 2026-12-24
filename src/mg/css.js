// Scoped styles for the mini-game overlays. Everything starts with mg-.
export const CSS = `
.mg{position:absolute;inset:0;overflow:hidden;touch-action:none;pointer-events:auto;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none;
 --ink:#1a1038;--cream:#fff6e0;--coral:#ff6b57;--mint:#38d6a8;--mango:#ffb52e;--sky:#5cc8ff;--me:#ffd23f;--sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px);
 --dsp:var(--display,ui-rounded,"SF Pro Rounded","Baloo 2",Nunito,"Arial Rounded MT Bold",system-ui,sans-serif);
 font-family:var(--text,ui-rounded,"SF Pro Rounded","Baloo 2",Nunito,"Arial Rounded MT Bold",system-ui,sans-serif);font-weight:900;color:#fff;line-height:1}
.mg *{box-sizing:border-box}
.mg-shk{position:absolute;inset:0;will-change:transform}
.mg-lay{position:absolute;inset:0;pointer-events:none}
.mg-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.mg-flash{position:absolute;inset:0;pointer-events:none;opacity:0}
/* outlined chunky lettering: a thick stroke copy sits behind the fill */
.mg-t{font-family:var(--dsp);position:relative;isolation:isolate;display:inline-block;white-space:nowrap;letter-spacing:.01em;color:var(--c,#fff);font-weight:900}
.mg-t::before{content:attr(data-t);position:absolute;left:0;top:0;z-index:-1;color:var(--ink);-webkit-text-stroke:var(--sw,.26em) var(--ink);text-shadow:0 .075em 0 var(--ink),0 .13em 0 var(--ink)}
.mg-w{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity;z-index:5;isolation:isolate}
.mg-w>.in{position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:.04em;line-height:1}.mg-w .in .mg-t+.mg-t{margin-top:1px}
/* the one small meter under the HUD */
.mg-top{position:absolute;left:0;right:0;top:var(--mgt,var(--mgtop,calc(92px + var(--sat))));display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;isolation:isolate}
.mg-sk{--mgt:max(var(--mgtop,92px),calc(108px + var(--sat)))}
.mg-pips{display:flex;gap:7px;align-items:center}
.mg-pip{width:20px;height:20px;border-radius:50%;background:#1a103899;border:3px solid var(--ink);box-shadow:inset 0 0 0 2px #ffffff38;transition:background .15s}
.mg-pip.now{background:#fff;animation:mg-bob .7s ease-in-out infinite}
.mg-pip.a{background:var(--mint)}.mg-pip.b{background:var(--mango)}.mg-pip.c{background:#ffe48a}.mg-pip.x{background:var(--coral)}
@keyframes mg-bob{50%{transform:scale(1.25)}}
/* stickers and pills */
.mg-pill{display:inline-flex;align-items:center;gap:9px;padding:10px 18px 11px;border-radius:22px;background:var(--cream);color:#2a1a55;border:3px solid var(--ink);box-shadow:0 4px 0 var(--ink);font-size:19px;font-weight:900;white-space:nowrap;line-height:1.1}
.mg-hint{position:absolute;left:12px;right:12px;display:flex;justify-content:center;bottom:calc(16px + var(--sab));pointer-events:none;z-index:4;animation:mg-hint .9s ease-in-out infinite}
@keyframes mg-hint{0%,100%{margin-bottom:0}50%{margin-bottom:9px}}
.mg-cue{position:absolute;left:10px;right:10px;display:flex;justify-content:center;bottom:calc(16px + var(--sab));pointer-events:none;z-index:4}
.mg-cue .mg-pill{font-size:21px;padding:11px 18px 12px;text-align:center;gap:8px;transition:background .12s}.mg-cue .mg-face{width:38px;height:38px;margin:-5px 0;flex:none;box-shadow:none}
.mg-cue.go .mg-pill{background:var(--mint);color:#0c2b24;font-size:26px;animation:mg-tap .3s ease-in-out infinite}.mg-cue.warn .mg-pill{background:var(--mango)}.mg-cue.bad .mg-pill{background:var(--coral);color:#2a0a08}
.mg-go{position:absolute;left:0;right:0;height:0;display:flex;justify-content:center;align-items:center;pointer-events:none;z-index:7}
.mg-go .gx{position:relative;display:flex;flex-direction:column;align-items:center;will-change:transform}
.mg-go .rib{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:112vw;padding:15px 6vw 17px;background:var(--cream);color:#24154f;border-top:5px solid var(--ink);border-bottom:5px solid var(--ink);box-shadow:inset 0 8px 0 var(--hue),inset 0 -8px 0 var(--hue),0 8px 0 #1a103866}
.mg-go .rib b{font-family:var(--dsp);font-size:24px;text-transform:uppercase;line-height:1.02;white-space:nowrap;letter-spacing:.005em}
.mg-go .em{position:relative;z-index:2;width:64px;height:64px;margin-bottom:-22px;border-radius:50%;background:var(--hue);border:4px solid var(--ink);display:grid;place-items:center}.mg-go .em svg{width:44px;height:44px;display:block;overflow:visible}
.mg-hand{position:absolute;left:0;top:0;pointer-events:none;z-index:6}
.mg-hand .in{width:84px;height:96px;margin:-14px 0 0 -34px;filter:drop-shadow(0 6px 0 #1a103866)}
.mg-hand svg{width:100%;height:100%;display:block}
.mg-bub{position:absolute;left:0;top:0;pointer-events:none;will-change:transform}
.mg-bub>div{transform:translate(-50%,-100%)}
.mg-bub span{display:block;position:relative;font-size:17px;line-height:1.1;padding:9px 13px 10px;border-radius:18px;background:#fff;color:#2a1a55;border:3px solid var(--ink);box-shadow:0 3px 0 var(--ink);white-space:nowrap;transform-origin:50% 120%}
.mg-bub span::after{content:"";position:absolute;left:50%;bottom:-12px;margin-left:-8px;border:8px solid transparent;border-top-color:var(--ink);border-bottom:0}
.mg-bub.go span{background:var(--mint);color:#0c2b24;font-size:21px}
/* chope: the free table, and whoever got there first */
.mg-free,.mg-thief{position:absolute;left:0;top:0;pointer-events:none}.mg-free .in{position:absolute;left:-70px;top:-70px;width:140px;height:140px;display:grid;place-items:center;isolation:isolate}
.mg-free svg{position:absolute;inset:0;transform:rotate(-90deg)}.mg-free circle{fill:none;stroke:var(--ink);stroke-width:20}.mg-free .g{stroke:var(--mint);stroke-width:12;stroke-dasharray:100}.mg-free .mg-t{animation:mg-tap .3s ease-in-out infinite}
.mg-thief .in{position:absolute;left:-39px;top:-39px}.mg-thief .mg-face{width:78px;height:78px;border-width:4px}
/* meters */
.mg-meter{position:relative;height:26px;border-radius:16px;background:#1a1038cc;border:3px solid var(--ink);box-shadow:0 3px 0 var(--ink),inset 0 0 0 2px #ffffff26;overflow:hidden}
.mg-meter i{position:absolute;inset:3px;border-radius:10px;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(#ffe48a,var(--mango))}
/* buttons */
.mg-btn{appearance:none;-webkit-appearance:none;border:4px solid var(--ink);border-radius:30px;font:inherit;color:#fff;min-height:64px;padding:0 20px;position:relative;touch-action:none;cursor:pointer;background:linear-gradient(var(--b1),var(--b2));box-shadow:0 8px 0 var(--b3),0 8px 0 4px var(--ink),0 16px 22px #0006,inset 0 3px 0 #ffffff66,inset 0 -7px 0 #0000001f;transition:transform .06s,box-shadow .06s,filter .2s,opacity .2s;isolation:isolate;outline:none}
.mg-btn.dn{transform:translateY(7px);box-shadow:0 1px 0 var(--b3),0 1px 0 4px var(--ink),0 4px 8px #0006,inset 0 3px 0 #ffffff44}
.mg-btn.no{filter:grayscale(.7) brightness(.6);opacity:.75}
.mg-dock{position:absolute;left:14px;right:14px;bottom:calc(22px + var(--sab));display:flex;gap:14px;justify-content:center;max-width:520px;margin:0 auto}
.mg-choice{flex:1;height:158px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:27px;transform-origin:50% 60%}
.mg-choice svg{width:84px;height:78px;display:block}
.mg-choice .mg-t{font-size:min(27px,6.6vw)}.mg-choice .mg-t.s{font-size:min(21px,5.2vw)}
.mg-lock{position:absolute;left:50%;bottom:calc(92px + var(--sab));transform:translateX(-50%);width:min(88vw,400px);border-radius:30px;border:4px solid var(--ink);padding:14px 16px 16px;text-align:center;background:linear-gradient(#3a2470,#24154f);box-shadow:0 8px 0 var(--ink),inset 0 3px 0 #ffffff33;display:flex;flex-direction:column;align-items:center;gap:10px}
.mg-lock svg.big{width:70px;height:64px}
.mg-lock .ttl{font-size:28px}.mg-lock .sub{font-size:17px;color:#d9ccff;font-weight:800;line-height:1.25}
.mg-lock.low{bottom:calc(20px + var(--sab))}
.mg-lock .ico{width:80px;height:72px;margin:-54px 0 -8px;display:block}
.mg-tag{background:var(--mango);border-radius:13px;padding:3px 11px 4px;border:3px solid var(--ink);margin-right:-8px}
/* faces */
.mg-faces{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;pointer-events:none;max-width:94vw}
.mg-face{position:relative;width:46px;height:46px;border-radius:50%;border:3px solid var(--ink);background:var(--pc,#888);box-shadow:0 3px 0 var(--ink);display:flex;align-items:center;justify-content:center;font-size:21px;transition:transform .25s cubic-bezier(.3,1.9,.5,1),filter .2s,opacity .2s}
.mg-face img{position:absolute;inset:-7px -3px 0 -3px;width:calc(100% + 6px);height:calc(100% + 6px);object-fit:contain;pointer-events:none}
.mg-face .dr0{position:absolute;inset:-7px -3px 0 -3px;overflow:hidden;border-radius:0 0 46% 46%}.mg-face .dr0 svg{position:absolute;left:0;bottom:0;width:100%;height:auto;display:block}
.mg-face.off{filter:saturate(.35) brightness(.62)}
.mg-face .tk{position:absolute;right:-7px;bottom:-7px;width:24px;height:24px;border-radius:50%;background:var(--mint);border:3px solid var(--ink);transform:scale(0);transition:transform .25s cubic-bezier(.3,1.9,.5,1)}
.mg-face .tk svg{width:100%;height:100%;display:block}
.mg-face.ok .tk{transform:scale(1)}
.mg-face .ct{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);min-width:26px;height:24px;padding:1px 6px 0;border-radius:13px;background:var(--mango);color:#2a1a55;border:3px solid var(--ink);font-size:16px;line-height:16px;text-align:center}
.mg-face .hd{position:absolute;right:-17px;top:-15px;width:34px;height:31px;z-index:3;animation:mg-bob .5s ease-in-out infinite}
.mg-face.me{box-shadow:0 0 0 3px #fff,0 5px 0 2px var(--ink)}
.mg-tbar{width:min(62vw,260px);height:16px;border-radius:10px;background:#1a1038cc;border:3px solid var(--ink);overflow:hidden}
.mg-tbar i{display:block;height:100%;background:linear-gradient(90deg,var(--mint),#b6ffdf);transform-origin:0 50%}
.mg-tbar.hot i{background:linear-gradient(90deg,var(--coral),var(--mango))}
.mg-boss{position:absolute;left:0;top:0;pointer-events:none}.mg-boss>div{transform:translate(-50%,-100%);width:max-content}
.mg-tally{padding:12px 12px 20px}.mg-tally .mg-faces{gap:20px 7px;padding:8px 0 2px}.mg-tally .mg-face{width:32px;height:32px}.mg-tally .hd{width:24px;height:22px;right:-11px;top:-12px}.mg-tally .ct{font-size:15px;min-width:22px;height:21px;line-height:14px;bottom:-14px}
/* trust me: who did it, how many fell for it */
.mg-got{bottom:calc(10px + var(--sab));flex-direction:row;gap:12px;padding:8px 14px 9px;text-align:left;width:min(94vw,420px)}.mg-got .mg-face{width:64px;height:64px;flex:none;border-width:4px}.mg-got b{font-family:var(--dsp);font-size:25px;line-height:1.05;display:block}.mg-got small{display:block;font-size:16px;line-height:1.2;color:#d9ccff;margin-top:4px}
.mg-lab .mg-face.soot{filter:brightness(.55) saturate(.35)}
/* packet labels, claim bubble */
.mg-lab{position:absolute;left:0;top:0;pointer-events:none;isolation:isolate;transition:opacity .2s}
.mg-lab.dim .mg-t{opacity:.5}
.mg-lab>div{transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:5px}
.mg-say{max-width:86vw;padding:13px 20px 14px;border-radius:26px;background:#fff;color:#2a1a55;border:4px solid var(--ink);box-shadow:0 6px 0 var(--ink);font-size:21px;line-height:1.2;text-align:center;position:relative}
.mg-say em{font-style:normal;color:#e2402a;font-size:29px;display:block;margin-top:2px}
.mg-say::after{content:"";position:absolute;left:50%;bottom:-20px;margin-left:-13px;border:13px solid transparent;border-top-color:var(--ink);border-bottom:0}
/* yusheng sign */
.mg-sign{position:absolute;left:50%;top:calc(var(--mgt,var(--mgtop,calc(92px + var(--sat)))) + 4px);transform:translateX(-50%);pointer-events:none;z-index:4}
.mg-sign>div{border-radius:34px;border:5px solid var(--ink);padding:10px 34px 16px;box-shadow:0 8px 0 var(--ink),inset 0 4px 0 #ffffff59,inset 0 -8px 0 #0000001f;min-width:250px;text-align:center;background:linear-gradient(var(--b1),var(--b2));isolation:isolate}
.mg-hint .mg-pill{white-space:normal}
.mg-sign .mg-t{font-size:min(62px,15vw)}
.mg-sign .mg-tbar{width:100%;margin-top:6px}
.mg-sign.wait .mg-tbar i{background:#fff}
.mg-small{position:absolute;left:14px;bottom:calc(20px + var(--sab));height:64px;border-radius:24px;font-size:19px;--b1:#b58cff;--b2:#7d4ff0;--b3:#5a31c4;z-index:6}
/* mrt: hot sign, track to the train door, crowd pushing back */
.mg-up .mg-hint{bottom:calc(92px + var(--sab))}.mg-up2 .mg-hint{bottom:calc(204px + var(--sab))}
.mg-sign.hot>div{animation:mg-hot .23s steps(2,jump-none) infinite}.mg-sign.hot .mg-tbar i{background:#fff}
@keyframes mg-hot{0%{filter:brightness(1)}100%{filter:brightness(1.25) saturate(1.3)}}
.mg-sign.mash .mg-t{animation:mg-tap .24s ease-in-out infinite}
@keyframes mg-tap{50%{transform:scale(.93)}}
.mg-trk{position:absolute;left:24px;right:24px;max-width:520px;margin:0 auto;bottom:calc(20px + var(--sab));height:46px;pointer-events:none}
.mg-trk .bar{position:absolute;left:0;right:0;top:11px;height:24px;border-radius:14px;border:3px solid var(--ink);box-shadow:0 4px 0 var(--ink),inset 0 0 0 2px #ffffff26;overflow:hidden;background:linear-gradient(90deg,#ffd23f 0 9%,#4b3f8a 9% 60%,#38d6a8 60%)}
.mg-trk .fill{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(#ffffffb0,#ffffff40)}
.mg-trk .dr{position:absolute;left:60%;top:0;bottom:0;width:7px;margin-left:-4px;background:var(--ink)}
.mg-trk .bar::after{content:'TRAIN';position:absolute;right:26px;top:1px;font-family:var(--dsp);font-size:13px;line-height:17px;letter-spacing:.06em;color:#0f4f3f}
.mg-trk.hot .bar{animation:mg-hot .23s steps(2,jump-none) infinite}
.mg-trk u{position:absolute;left:-9px;top:14px;width:18px;height:18px;border-radius:50%;border:3px solid var(--ink);background:var(--pc)}
.mg-trk .fc{position:absolute;left:-23px;top:0;will-change:transform}
/* teh: how full this cup is */
.mg-cup{position:absolute;left:16px;right:16px;max-width:460px;margin:0 auto;bottom:calc(22px + var(--sab));height:44px;display:flex;align-items:center;gap:12px;pointer-events:none}.mg-cup .cp{isolation:isolate;flex:none}
.mg-cup .tr{position:relative;flex:1;height:36px;border-radius:18px;border:4px solid var(--ink);background:#1a1038cc;box-shadow:0 4px 0 var(--ink);overflow:hidden}
.mg-cup i{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(#ffe9c4 0 28%,#e08a3c 28%)}.mg-cup u{position:absolute;right:0;top:0;bottom:0;width:12%;background:repeating-linear-gradient(45deg,#38d6a8 0 8px,#1fb386 8px 16px);opacity:.75}
.mg-cup.hot .tr{animation:mg-hot .23s steps(2,jump-none) infinite;border-color:var(--gold,#ffd23f)}.mg-cup.out .tr{border-color:var(--coral)}
.mg-up3 .mg-cue,.mg-up3 .mg-hint{bottom:calc(82px + var(--sab))}
/* seat: the dial. straight up is the top of the swing */
.mg-dial{transition:opacity .2s;position:absolute;left:50%;bottom:calc(10px + var(--sab));width:264px;height:144px;margin-left:-132px;pointer-events:none;transform:translateX(var(--wob,0px))}
.mg-dial svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 5px 0 #1a1038)}
.mg-dial path{fill:none;stroke-width:27;stroke-linecap:butt}
.mg-dial .bg{stroke:#1a1038;stroke-width:38;stroke-linecap:round}.mg-dial .lo{stroke:#7a63d6}.mg-dial .ok{stroke:#38d6a8}.mg-dial .hi{stroke:#ffd23f;stroke-width:33}.mg-dial .no{stroke:#ff4a3d}
.mg-dial .nd{position:absolute;left:50%;top:88.7%;width:0;height:0;will-change:transform;transform:rotate(-90deg)}
.mg-dial .nd i{position:absolute;left:-9px;bottom:52px;width:18px;height:72px;border-radius:10px;background:#fff;border:4px solid var(--ink)}
.mg-dial.on .nd i{background:var(--me)}
.mg-dial .lb{position:absolute;left:0;right:0;bottom:8px;text-align:center;font-size:29px;isolation:isolate}
.mg-dial .lb.go .mg-t{--c:var(--me);font-size:33px}.mg-dial .lb.hot .mg-t{--c:#ff8a7a;font-size:33px}.mg-dial .lb.dim{opacity:.35}.mg-dial .lb.up .mg-t{--c:#d9ccff}
/* the tag over the yellow zone */
.mg-dial .tg{position:absolute;left:50%;bottom:calc(100% + 1px);transform:translateX(-50%);transition:opacity .2s}.mg-dial .tg span{display:block;position:relative;white-space:nowrap;font-size:20px;line-height:1.1;padding:7px 15px 8px;border-radius:16px;background:var(--cream);color:#24154f;border:3px solid var(--ink)}
.mg-dial .tg span::after{content:"";position:absolute;left:50%;bottom:-13px;margin-left:-10px;border:10px solid transparent;border-top:12px solid var(--ink);border-bottom:0}
.mg-dial .tg.low span{font-size:16px;padding:4px 11px 5px;background:#ffd23f}.mg-dial .tg.wait span{background:#d9ccff}.mg-dial .tg.bad span{background:#ff8a7a}.mg-dial .tg.go span{background:#ffd23f;font-family:var(--dsp);font-size:34px;padding:8px 20px 9px}
.mg-dial.yel .hi{stroke:#fff3a8;stroke-width:44}
/* dash: a floor sign, and two big buttons */
.mg-floor{display:flex;flex-direction:column;align-items:center;gap:4px}
.mg-plate{flex-wrap:wrap;justify-content:center;white-space:normal;max-width:290px}
.mg-rule{flex-basis:100%;display:block;font-size:16px;line-height:1.15;text-align:center;color:#5a4a86;margin-top:3px}
.ribon .mg-w,.ribon .mg-sign{visibility:hidden}
.mg-climb{position:absolute;left:10px;width:38px;border-radius:19px;background:#1a1038e8;box-shadow:0 0 0 3px #6a4fc0;z-index:3;pointer-events:none}
.mg-climb .fl{position:absolute;left:50%;top:-13px;transform:translateX(-50%);font-family:var(--dsp);font-size:16px;line-height:1;color:#1a1038;background:#ffe14d;border-radius:8px;padding:4px 6px;border:3px solid var(--ink)}
.mg-climb .q{position:absolute;left:5px;bottom:0;width:28px;height:28px;margin-bottom:-14px;will-change:transform}.mg-climb .q .mg-face{width:28px;height:28px;border-width:2px;margin:0}
.mg-climb .q.me{left:0;width:40px;height:40px;margin-bottom:-20px;z-index:5}.mg-climb .q.me .mg-face{width:40px;height:40px;border:3px solid #ffe14d}
.mg-climb .q .tk{display:none}
.mg-floor .n{font-family:var(--dsp);font-size:30px;line-height:1;padding:5px 16px 6px;border-radius:22px;background:linear-gradient(#2b1014,#190709);color:#ffc23c;border:4px solid var(--ink);box-shadow:0 5px 0 var(--ink),inset 0 0 0 2px #ffffff1f;white-space:nowrap;font-variant-numeric:tabular-nums}
.mg-floor .g{font-size:19px;line-height:1.1;padding:5px 14px 6px;border-radius:14px;background:var(--ink);white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}
.mg-floor .g:empty{visibility:hidden}.mg-floor .g.up{background:#0f7355}
.mg-lane{position:absolute;left:0;right:0;bottom:calc(20px + var(--sab));height:128px;pointer-events:none;max-width:640px;margin:0 auto}
.mg-pad{position:absolute;top:0;width:45.5%;height:120px;border-radius:34px;border:5px solid var(--ink);display:flex;align-items:center;justify-content:center;transition:transform .05s;background:linear-gradient(#6ff2c4,#1fb386);box-shadow:0 8px 0 #0f7355,0 8px 0 5px var(--ink),inset 0 4px 0 #ffffff80,inset 0 -8px 0 #0000001f}
.mg-pad.l{left:3%}.mg-pad.r{right:3%}
.mg-pad .aw{width:96px;height:88px;display:block}.mg-pad .aw svg{width:100%;height:100%;display:block}.mg-pad.r .aw{transform:scaleX(-1)}
.mg-pad .pl{display:none;width:70px;height:90px;margin-top:-10px}.mg-pad .pl svg{width:100%;height:100%;display:block}
.mg-pad.x{background:linear-gradient(#57496f,#362a58);box-shadow:0 3px 0 var(--ink);transform:translateY(6px)}.mg-pad.x .aw{display:none}.mg-pad.x .pl{display:block}
.mg-pad.dn{transform:translateY(8px);box-shadow:0 1px 0 #0f7355,0 1px 0 5px var(--ink),inset 0 4px 0 #ffffff55}
.mg-lane.no .mg-pad{filter:grayscale(1) brightness(.7)}
/* fart: secret card, head tags, two actions */
.mg-sec{position:absolute;left:50%;bottom:calc(18px + var(--sab));width:min(92vw,400px);margin-left:calc(min(92vw,400px) / -2);border-radius:30px;border:5px solid var(--ink);background:var(--cream);color:#24154f;padding:16px 18px 18px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;box-shadow:0 9px 0 var(--ink),0 22px 40px #0009;z-index:9;pointer-events:none}
.mg-sec .k{font-size:16px;color:#6a5a94;display:flex;gap:7px;align-items:center}.mg-sec .k svg{width:24px;height:24px}
.mg-sec b{font-family:var(--dsp);font-size:27px;line-height:1.14}
.mg-sec .mg-face{width:92px;height:92px;border-width:4px;margin:6px 0 0}.mg-sec .mg-face .tk{width:36px;height:36px;right:-8px;bottom:-4px}
.mg-sec .fart{position:absolute;right:-26px;top:-20px;width:52px;height:46px}
.mg-tags{position:absolute;inset:0;pointer-events:none}
.mg-tg{position:absolute;left:0;top:0;will-change:transform}
.mg-tg>div{transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:2px}
.mg-tg .nm{position:relative;display:flex;align-items:center;gap:4px;font-size:15px;line-height:1;padding:4px 8px 5px;border-radius:11px;background:var(--ink);color:#fff;white-space:nowrap;max-width:var(--tw,96px);border:2px solid var(--pc);transition:background .15s}
.mg-tg .nm span{overflow:hidden;text-overflow:ellipsis}
.mg-tg .vt{display:none;position:absolute;right:-9px;bottom:-9px;width:22px;height:22px;border-radius:50%;background:var(--sky);border:2px solid var(--ink)}.mg-tg .vt svg{width:100%;height:100%;display:block}.mg-tg.voted .vt{display:block}.mg-tg.me .nm{padding:0;border:0;width:0;height:0}.mg-tg.me .vt{right:-34px;bottom:-22px}
.mg-tg.sel .nm{background:#fff;color:#24154f}
.mg-tg.me .nm{background:var(--pc);color:#24154f}
.mg-tg .vc{display:flex;align-items:center;height:31px;margin-bottom:-1px}.mg-tg .vc:empty{display:none}
.mg-tg .vc .mg-face{width:31px;height:31px;border-width:2px;box-shadow:none;margin-left:-7px;font-size:13px}.mg-tg .vc .ck{width:28px;height:28px;border-radius:50%;background:var(--mint);border:2px solid var(--ink);z-index:2;flex:none}.mg-tg .vc .ck svg{display:block;width:100%;height:100%}
.mg-rings{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.mg-talk{position:absolute;left:0;top:0;z-index:6}
.mg-talk>div{position:relative;display:flex;align-items:center;gap:10px;width:max-content;max-width:94vw;transform-origin:50% 100%;background:#fff;color:#24154f;border:4px solid var(--ink);border-radius:24px;padding:8px 14px 9px 10px;font-size:21px;line-height:1.08;box-shadow:0 5px 0 var(--ink)}
.mg-talk small{display:block;font-size:16px;color:#6a5a94;margin-bottom:2px}.mg-talk span{white-space:nowrap}
.mg-talk .mg-face{width:46px;height:46px;flex:none;box-shadow:none}.mg-talk .mg-face .tk{width:24px;height:24px;right:-7px;bottom:-5px}
.mg-talk .tail{position:absolute;bottom:-20px;width:0;height:0;margin-left:-3px;border:11px solid transparent;border-top:18px solid var(--ink);border-bottom:0}
.mg-ask{position:absolute;left:50%;bottom:calc(16px + var(--sab));width:min(94vw,440px);margin-left:calc(min(94vw,440px) / -2);display:flex;flex-direction:column;align-items:center;gap:9px;z-index:6}
.mg-ask .q{font-family:var(--dsp);font-size:21px;line-height:1.12;padding:8px 16px 9px;border-radius:18px;background:var(--cream);color:#24154f;border:3px solid var(--ink);box-shadow:0 4px 0 var(--ink);text-align:center;max-width:100%}
.mg-ask .two{display:flex;gap:10px;width:100%}
.mg-act{flex:1;min-width:0;min-height:96px;border-radius:26px;padding:8px 6px 9px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;box-shadow:0 7px 0 var(--b3),0 7px 0 4px var(--ink),inset 0 3px 0 #ffffff66,inset 0 -7px 0 #0000001f}
.mg-act .t{font-family:var(--dsp);font-size:22px;line-height:1.02;color:#fff;text-shadow:0 2px 0 #1a1038b0;max-width:100%;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.mg-act .u{font-size:15px;line-height:1.1;color:#1a1038;font-weight:900}
.mg-act .no1{position:absolute;left:-5px;top:-11px;width:30px;height:30px;border-radius:50%;background:#fff;color:#24154f;border:3px solid var(--ink);font-family:var(--dsp);font-size:18px;line-height:23px;text-align:center}
.mg-act.wait{filter:saturate(.35) brightness(.78)}.mg-act.done{--b1:#5a4b8c!important;--b2:#41336f!important;--b3:#2a1f52!important;transform:translateY(5px)}.mg-act.done .u{color:#d9ccff}
.mg-act.hot{animation:mg-hint2 .55s ease-in-out infinite}@keyframes mg-hint2{50%{transform:scale(1.05)}}
.mg-peek{position:absolute;right:10px;width:62px;height:62px;border-radius:50%;padding:0;min-height:0;--b1:#8f7bff;--b2:#5b3fd6;--b3:#3a249c;z-index:10;display:flex;align-items:center;justify-content:center}.mg-peek svg{width:40px;height:40px}
.mg-out{padding:9px 10px 10px;gap:6px;width:min(94vw,420px)}.mg-lock.mg-out.low{bottom:calc(10px + var(--sab))}
.mg-out .ttl{font-size:21px;line-height:1.1;font-family:var(--dsp)}
.mg-out .rw{display:flex;align-items:center;gap:10px;width:100%;background:#ffffff14;border-radius:16px;padding:3px 10px;min-height:48px}
.mg-out .rw .l{flex:none;width:58px;font-size:16px;line-height:1.05;text-align:left}.mg-out .rw .mg-faces{flex:1;gap:4px;justify-content:flex-start;padding:2px 0;flex-wrap:nowrap}.mg-out.tight .rw .mg-face+.mg-face{margin-left:-14px}.mg-out .rw .mg-face{width:36px;height:36px;font-size:16px}
.mg-out .rw .g{flex:none;font-family:var(--dsp);font-size:17px;color:#ffd23f;text-align:right;line-height:1.05}.mg-out .rw .g small{display:block;font-size:15px;color:#fff;font-weight:900}
@media (max-height:520px){.mg-sk{--mgt:var(--mgtop,92px)}.mg-dial{left:auto;right:14px;margin:0;transform:translateX(var(--wob,0px)) scale(.86);transform-origin:100% 100%}.mg-up2 .mg-hint{bottom:calc(14px + var(--sab));justify-content:flex-start}.mg-choice{height:92px;flex-direction:row;gap:12px}.mg-choice svg{width:60px;height:56px}.mg-lock{padding:8px 14px 10px;bottom:calc(14px + var(--sab))}.mg-lock .ico{margin-top:-46px}
.mg-sign{transform:translateX(-50%) scale(.62);transform-origin:50% 0}.mg-hand .in{width:60px;height:69px}.mg-lane{height:84px;max-width:none}.mg-pad{height:78px;width:26%}.mg-pad .aw{width:70px;height:62px}.mg-pad .pl{width:46px;height:60px}.mg-floor{flex-direction:row}.mg-floor .n{font-size:28px;padding:4px 14px 5px}.mg-go .rib{padding:9px 6vw 10px}
.mg-ask{left:auto;right:12px;margin:0;width:min(44vw,360px);bottom:10px}.mg-act{min-height:70px}.mg-ask .q{font-size:18px;padding:5px 12px 6px}.mg-sec{left:auto;right:12px;margin:0;width:min(46vw,380px);bottom:12px;padding:10px 14px 12px;gap:6px}.mg-sec .mg-face{width:60px;height:60px}.mg-sec b{font-size:21px}.mg-out{left:auto;right:12px;transform:none;width:min(48vw,400px)}.mg-out .rw{min-height:44px;padding:4px 10px}.mg-out .ttl{font-size:19px}}
@media (max-width:350px){.mg-talk>div{font-size:18px;gap:7px;padding:7px 11px 8px 8px}.mg-talk .mg-face{width:38px;height:38px}.mg-tg .vc .mg-face{width:26px;height:26px}.mg-tg .vc .ck{width:24px;height:24px}.mg-tg .vc{height:26px}.mg-act .t{font-size:19px}.mg-act .u{font-size:14px}.mg-sec b{font-size:23px}.mg-ask .q{font-size:19px}.mg-tg .nm{font-size:13.5px;padding:3px 6px 4px}.mg-out .rw .l{width:70px;font-size:16px}}
`;
let el = null, users = 0;
export function useCSS() { users++; if (!el) { el = document.createElement('style'); el.setAttribute('data-mg', ''); el.textContent = CSS; document.head.appendChild(el); } return () => { if (--users <= 0 && el) { el.remove(); el = null; users = 0; } }; }
