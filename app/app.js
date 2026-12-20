{
const PAT={t:['tがラ行になる','get it → ゲリッ'],l:['つながる','come on in → カモニン'],d:['消える','is he → イズィ'],s:['縮む','going to → ガナ'],m:['混ざる','meet you → ミーチュ'],k:['会話','2人のやりとりを聞いて、内容を答える'],g:['長い文','1文が長い英語を聞いて、内容を答える']};
const STEP=['音→カタカナ','カタカナ→英文','英文→意味'],SP={s:'0.5倍',n:'普通',q:'早め'},GAP=[1,3,7,14,30,60],PER=5,MAX=3;
// 記録 r.m=='d' はドラマモード（音→意味の1問だけ）
// r.m=='l' は会話・長い文（音→内容の1問だけ）。s.c がある問題がそれで、s.d はせりふ、s.a は答え（先頭が正解）
const LONG='会話・長い文（音→内容）',lab=(r,i)=>r.m=='l'?LONG:r.m=='d'?'ドラマ（音→意味）':r.m=='i'?'すぐ意味（音→意味）':STEP[i],fld=(r,i)=>r.m?'ja':['nv','en','ja'][i];
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const plain=s=>s.replace(/_/g,' '),no=i=>String(i).padStart(3,'0'),by=i=>DATA.find(s=>s.id==i);
// 選択肢 k：-1＝正解、0〜＝似ている文。4つ目の印は * 人の聞き分け、~ 人の聞き分け（解説だけ）、+ と - 似ている音
// 答え方：''＝じっくり（3段階） i＝すぐ意味 d＝ドラマ（3回まで）
const MODE={'':['じっくり','音 → カタカナ → 英文 → 意味','1つずつ確かめる。何度でも聞ける'],i:['すぐ意味','音 → 意味','0.5倍も使える。何度でも聞ける'],d:['ドラマ','音 → 意味','聞けるのは3回まで。0.5倍なし']};
const KIND={'':['ミックス','全部まぜて出す'],s:['短い文','音のつながり'],k:['会話','2人のやりとり'],g:['長い文','1文をじっくり']};
const kin=(s,p)=>!p||(p=='s'?!s.c:s.p==p);
// 内容の質問に答える段階か（会話の3段階目と、会話・長い文をいきなり答えるとき）
const isQ=(s,m,i)=>!!s.c&&(!!m||i==2&&s.p=='k');
// 会話・長い文：s.x.k＝カタカナと英文で問うせりふ、s.x.v＝その似ている文
const tri=a=>({en:a[0],nv:a[1],ja:a[2]}),opt=(s,k,q)=>s.c?q?{en:'',nv:'',ja:s.a[k+1]}:tri(k<0?s.d[s.x.k]:s.x.v[k]):k<0?{en:plain(s.en),nv:s.nv,ja:s.ja}:{en:s.d[k][0],nv:s.d[k][1],ja:s.d[k][2]};
const who=d=>d[3]=='*'||d[3]=='~';
const day=(t=Date.now())=>{const d=new Date(t);return Math.floor((t-d.getTimezoneOffset()*6e4)/864e5)};
const md=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}`};
const PL='<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 1l13 8-13 8z"/></svg>';
const ties=s=>esc(s).replace(/_/g,'<span class="tie"> <svg viewBox="0 0 24 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 2Q12 12 22 2"/></svg></span>');

/* 保存 */
const KEY='linkish.v1';let D={v:1,sr:{},log:[],ses:null,sp:'n'};
try{const x=JSON.parse(localStorage.getItem(KEY));if(x?.v==1)D={...D,...x}}catch{}
let warned=0;
const save=()=>{D.log=D.log.slice(-2500);try{localStorage.setItem(KEY,JSON.stringify(D))}catch{if(!warned++)toast('このブラウザでは記録が保存できないみたい。')}};

/* お知らせ・コピー */
let tm;const toast=t=>{clearTimeout(tm);const e=$('#toast');e.textContent=t;e.hidden=false;tm=setTimeout(()=>e.hidden=true,4500)};
const copy=async(t,msg)=>{try{await navigator.clipboard.writeText(t);toast(msg)}catch{
 $('#man')?.remove();const d=document.createElement('div');d.id='man';d.className='in';d.innerHTML='<h2>長押しでコピーしてね</h2><textarea rows="10" readonly aria-label="コピー用の文章"></textarea>';app.append(d);const a=d.querySelector('textarea');a.value=t;a.focus();a.select()}};

/* 音 */
const au=new Audio(),sy=window.speechSynthesis,mem={};let tk=0,onb=null,ac;
const url=s=>`a/${s.id}-${s.h}.json`;
const cacheP=(async()=>{try{return await caches.open('linkish-audio')}catch{return null}})();
const raw=async u=>{const c=await cacheP;let r=c&&await c.match(u);if(r)return r;r=await fetch(u);if(r.status==404){const e=Error();e.name='Gone';throw e}if(!r.ok)throw 0;if(c)try{await c.put(u,r.clone())}catch{}return r};
const load=s=>mem[s.id]??=raw(url(s)).then(r=>r.json()).then(p=>{const o={};for(const k in p)o[k]=URL.createObjectURL(new Blob([Uint8Array.from(atob(p[k]),c=>c.charCodeAt(0))],{type:'audio/mpeg'}));return o}).catch(e=>{delete mem[s.id];throw e});
const drop=keep=>{for(const i in mem)if(!keep.includes(+i)){mem[i].then(o=>Object.values(o).forEach(URL.revokeObjectURL)).catch(()=>{});delete mem[i]}};
const lit=b=>{onb?.classList.remove('on');onb=b;b?.classList.add('on')};
let seqN=null;au.onended=()=>{lit(null);const f=seqN;seqN=null;f&&f()};
const stop=()=>{tk++;seqN=null;au.pause();try{sy?.cancel()}catch{}lit(null)};
// iPhoneは、押した直後に1度鳴らしておくと、読み込み後でも再生できる
const SIL='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';let unlocked=0;
const unlock=()=>{if(!unlocked++){au.src=SIL;au.play().catch(()=>{})}};
const play=async(s,k,b,auto)=>{stop();const id=tk;lit(b);
 try{const o=await load(s);if(id!=tk)return;const a=k<0?'c':k;au.src=o[a+D.sp]||o[a+'n'];await au.play()}
 catch(e){if(id!=tk||e?.name=='AbortError')return;lit(null);if(e?.name=='Gone')return renew();if(e?.name=='NotAllowedError'){if(!auto)toast('もう一度押してみて。')}else toast('音を読み込めなかった。電波のあるところで一度開いてね。')}};
const seq=(s,ks)=>{const go=async i=>{if(i>=ks.length)return;await play(s,ks[i],$(`.snd[data-a=sim][data-k="${ks[i]}"]`));const id=tk;if(onb)seqN=()=>setTimeout(()=>id==tk&&go(i+1),450)};go(0)};
const sayJa=(t,b)=>{stop();const id=tk,bad=()=>{if(id==tk){lit(null);toast('このスマホでは日本語の読み上げが使えないみたい。')}};if(!sy)return bad();lit(b);
 const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate={s:.6,n:1,q:1.2}[D.sp];const v=sy.getVoices().find(v=>v.lang.replace('_','-')=='ja-JP');if(v)u.voice=v;
 let ok=0;u.onstart=()=>ok=1;u.onend=()=>{if(id==tk)lit(null)};u.onerror=bad;sayJa.u=u;sy.speak(u);setTimeout(()=>{if(!ok&&!sy.speaking)bad()},2500)};
const seg=(c,ks='snq')=>`<div class="seg ${c||''}" role="group" aria-label="速さ">${Object.entries(SP).filter(x=>ks.includes(x[0])).map(([k,n])=>`<button data-sp="${k}" aria-pressed="${D.sp==k}">${n}</button>`).join('')}</div>`;

/* 出題する文を選ぶ */
const due=()=>DATA.filter(s=>D.sr[s.id]&&D.sr[s.id].due<=day()).sort((a,b)=>D.sr[a.id].due-D.sr[b.id].due);
const fresh=()=>{const g=Object.keys(PAT).map(p=>DATA.filter(s=>s.p==p&&!D.sr[s.id])),o=[];while(g.some(x=>x.length))g.forEach(x=>x.length&&o.push(x.shift()));return o};
const mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=p=>{const f=a=>a.filter(s=>kin(s,p)),a=f(due()).slice(0,PER);a.push(...f(fresh()).slice(0,PER-a.length));
 if(a.length<PER)a.push(...f(DATA).filter(s=>!a.includes(s)).sort((x,y)=>(D.sr[x.id]?.due||0)-(D.sr[y.id]?.due||0)).slice(0,PER-a.length));return a};
const start=(l,p)=>{const ids=mix(l).map(s=>s.id);const m=D.lv||'';D.ses={ids,m,p,i:0,step:m?2:0,ans:[],cur:[],t:Date.now()};turn(1)};
const pool=s=>{if(s.c)return[0,1,2];const ks=s.d.map((_,i)=>i).filter(i=>s.d[i][3]!='~'),h=mix(ks.filter(i=>s.d[i][3]!='-')).slice(0,D.ses?.m?3:2);return[...h,...mix(ks.filter(i=>!h.includes(i))).slice(0,3-h.length)]};
const turn=auto=>{const S=D.ses;const s=by(S.ids[S.i]);S.ord=mix([-1,...pool(s)]);S.got=null;S.sel=null;S.uns=0;S.pl={};if(S.m=='d'&&D.sp=='s')D.sp='n';save();drop(S.ids.slice(S.i,S.i+2));const n=by(S.ids[S.i+1]);quiz();if(auto)hit(s);if(n)load(n).catch(()=>{})};
const left=()=>MAX-Object.values(D.ses.pl).reduce((a,b)=>a+b,0);
const tgt=s=>s.p=='k'&&!isQ(s,D.ses.m,D.ses.step)?s.x.k:-1;
const hit=s=>{const S=D.ses,lim=S.m=='d'&&S.got==null;if(lim&&left()<=0)return toast('聞けるのは3回まで。意味を選んでみて。');D.ses.pl[D.sp]=(D.ses.pl[D.sp]||0)+1;play(s,tgt(s),$('.play'),1);if(lim){const e=$('.play span');if(e)e.textContent=again()}};
const again=()=>D.ses.m=='d'&&D.ses.got==null?left()>0?`もう一度聞く（あと${left()}回）`:'もう聞けないよ':'もう一度聞く';

const show=(h,v)=>{app.innerHTML=h;document.body.classList.toggle('quiz',v=='quiz');$$('#nav button').forEach(b=>b.dataset.go==v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));scrollTo(0,0);upd()};
const top=S=>`<div class="in top"><button data-a="quit">やめる</button><div class="prog" role="img" aria-label="${S.i+1}問目 / ${S.ids.length}問">${S.ids.map((_,i)=>`<i class="${i<S.i?'d':i==S.i?'c':''}"></i>`).join('')}</div><span class="sub">${S.i+1} / ${S.ids.length}</span></div>`;
const quiz=()=>{const S=D.ses,s=by(S.ids[S.i]),n=S.step,f=['nv','en','ja'][n],done=S.got!=null,q=isQ(s,S.m,n),L=s.c&&!q,o=k=>opt(s,k,q),me=o(-1);
 const head=q||s.c&&n==0?`<p class="scene">${esc(s.sc)}<b>${esc(s.nv)}</b></p>`:n==0||S.m&&!done?'':S.m||n==1?`<p class="kata ${L?'lg':''}">${esc(me.nv)}</p>`:`<p class="kata ${L?'lg':''}" lang="en">${esc(me.en)}</p>`;
 show(top(S)+`<div class="ear"><div class="in">${head}<button class="play" data-a="hear">${PL}<span>${again()}</span></button>${seg('',S.m=='d'?'nq':'snq')}${L&&s.p=='k'?'<button class="whole" data-a="whole">会話を通して聞く</button>':''}</div></div>
 <div class="in"><p class="q">${[L&&s.p=='k'?'このせりふ、なんて聞こえた？':'なんて聞こえた？','英語にすると？',q?esc(s.q):S.m?'なんて言ってた？':'どういう意味？'][n]}</p><div class="opts">${S.ord.map(k=>`<button class="opt ${L?'lg':''} ${f=='ja'?'ja':''} ${done?k<0?'ok':k==S.got?'ng':'':k===S.sel?'sel':''}" data-o="${k}" ${f=='en'?'lang="en"':''} ${done?'disabled':`aria-pressed="${k===S.sel}"`}>${esc(o(k)[f])}${done&&k<0?'<em>正解</em>':done&&k==S.got?'<em>選んだ答え</em>':''}</button>`).join('')}</div>
 ${done?`<div class="fb">${S.got>=0&&!q?`<p class="sub">あなたの答えは「${esc(o(S.got).en)}」 ${esc(o(S.got).ja)}</p><div class="row"><button data-a="cmpng">選んだほうの音</button><button data-a="cmpok">正解の音</button></div>`:''}<button class="big main" data-a="next">${n<2?'次へ':'解説を見る'}</button></div>`
 :`<button class="big main" data-a="fix" ${S.sel==null?'disabled':''}>これで答える</button><button class="uns" data-a="uns" aria-pressed="${!!S.uns}">自信なし（当たっても復習に回す）</button>`}</div>`,'quiz')};
const choose=k=>{D.ses.sel=k;save();$$('.opt').forEach(b=>{const on=+b.dataset.o===k;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on)});$('[data-a=fix]').disabled=false};
const answer=k=>{const S=D.ses;if(S.got!=null)return;S.got=k;S.cur.push({k,u:S.uns,pl:S.pl});if(S.step==2)finish(S);save();const y=scrollY;quiz();scrollTo(0,y);$('[data-a=next]').scrollIntoView({block:'nearest'});$('[data-a=next]').focus({preventScroll:true})};
const finish=S=>{const id=S.ids[S.i],r={id,t:Date.now(),a:S.cur};if(S.cur.length==1)r.m=by(id).c?'l':S.m||'i';D.log.push(r);S.ans.push(r);const good=S.cur.every(x=>x.k<0&&!x.u),o=D.sr[id]||{b:0,due:0},early=o.due>day();
 const b=good?(early?o.b:Math.min(o.b+1,GAP.length)):0;D.sr[id]={b,due:good&&early?o.due:day()+(good?GAP[b-1]:1)}};

/* 解説 */
const last=id=>{for(let i=D.log.length;i--;)if(D.log[i].id==id)return D.log[i]};
const mark=x=>(x.k<0?'○':'×')+(x.u?'（自信なし）':'');
const PRO=[['you','「ユ」。前が t なら「チュ」、d なら「ジュ」に混ざる'],['he','文の途中だと h が消えて「イ」。文の頭では「ヒ」'],['she','「シ」。息の音はいつも残るので、聞こえたら彼女'],['it','「イッ」。最後が詰まって止まる'],['him','h が消えて「イム」。最後に口を閉じる'],['her','h が消えて「ア」。舌を引いたまま伸びる'],['his','h が消えて「イズ」。最後がにごる'],['they','「ゼイ」。舌先を歯に当てる、にごった音で始まる'],['them','「ゼム」。him と似るけど、頭ににごった音が付く'],['we','「ウィ」。唇を丸めてから開く'],['I','「アイ」。前の語にくっつきやすい'],['me','「ミ」。短く弱い'],['us','「アス」。最後は息だけ'],['your','「ユア」。you より後ろが伸びる'],['my','「マイ」。弱まりにくく、はっきり聞こえる'],['their','「ゼア」。they や them と頭の音が同じ']];
const prs=t=>plain(t).toLowerCase().match(/[a-z]+(?=['’ .,?!])/g)||[];
const whos=s=>[-1,...s.d.map((_,i)=>i).filter(i=>who(s.d[i]))],sims=s=>s.d.map((_,i)=>i).filter(i=>!who(s.d[i]));
// 行ごとに数が違う語だけを出す
const diff=s=>{const L=whos(s).map(k=>prs(opt(s,k).en));return PRO.map(p=>p[0]).filter(w=>{const n=L.map(l=>l.filter(x=>x==w.toLowerCase()).length);return n.some(x=>x!=n[0])})};
const tips=s=>{const d=diff(s);return PRO.filter(p=>d.includes(p[0]))};
const hl=(s,t)=>{const d=diff(s);return esc(t).replace(/(&#39;)|\b([A-Za-z]+)\b/g,(m,q)=>!q&&d.some(w=>w.toLowerCase()==m.toLowerCase())?`<mark>${m}</mark>`:m)};
const row=(s,k,h)=>{const o=opt(s,k);return `<button class="snd" data-a="sim" data-k="${k}" data-id="${s.id}">${PL}<span><b>${esc(o.nv)}${k<0?'<i>この問題</i>':''}</b><small lang="en" class="e">${h?hl(s,o.en):esc(o.en)}</small><small>${esc(o.ja)}</small></span></button>`};
const card=(s,r)=>`<div class="ans"><p class="kata">${esc(s.nv)}</p><p class="en" lang="en">${ties(s.en)}</p><p class="mean">${esc(s.ja)}</p>
<h2>聞き比べ</h2>${seg('s2')}<button class="snd" data-a="nat" data-id="${s.id}">${PL}<span><b>ネイティブの音</b><small>${esc(s.nv)}</small></span></button><button class="snd" data-a="jpn" data-id="${s.id}">${PL}<span><b>日本読みの音</b><small>${esc(s.jp)}</small></span></button>
<h2>なんでそうなる？</h2><p class="sub">弧でつないだところで音が変わる。パターンは「${PAT[s.p][0]}」。</p><ul class="why" style="margin-top:8px">${s.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>
<h2>だれの話？ 聞き分け</h2><p class="sub">黄色のところだけに集中して、続けて聞いてみて。</p><button class="line" style="width:100%;margin-top:8px" data-a="seq" data-id="${s.id}">続けて聞き比べる</button>${whos(s).map(k=>row(s,k,1)).join('')}<ul class="tips">${tips(s).map(([w,t])=>`<li><b lang="en">${w}</b><span>${t}</span></li>`).join('')}</ul>
<h2>似ている音</h2>${sims(s).map(k=>row(s,k)).join('')}
${r?`<h2>あなたの答え</h2><ul class="res">${r.a.map((x,i)=>`<li><span>${lab(r,i)}</span><b>${mark(x)}</b></li>`).join('')}</ul>`:''}<button class="line" style="width:100%;margin-top:14px" data-a="c1" data-id="${s.id}">この問題をコピー（AIに質問用）</button></div>`;
const me=(s,r)=>`${r?`<h2>あなたの答え</h2><ul class="res">${r.a.map((x,i)=>`<li><span>${lab(r,i)}</span><b>${mark(x)}</b></li>`).join('')}</ul>`:''}<button class="line" style="width:100%;margin-top:14px" data-a="c1" data-id="${s.id}">この問題をコピー（AIに質問用）</button>`;
const tcard=(s,r)=>`<div class="ans"><p class="scene">${esc(s.sc)}<b>${esc(s.nv)}</b></p><p class="mean">${esc(s.q)}<br><b>${esc(s.a[0])}</b></p>
<h2>通して聞く</h2>${seg('s2')}<button class="snd" data-a="nat" data-id="${s.id}">${PL}<span><b>最初から最後まで</b></span></button>
<h2>${s.p=='k'?'せりふを1つずつ':'文をくわしく'}</h2>${s.d.map((d,i)=>`<div class="say ${s.p=='k'?d[5]:''}"><button class="snd" data-a="sim" data-k="${i}" data-id="${s.id}">${PL}<span>${s.p=='k'?`<small>${d[5]=='F'?'女性':'男性'}</small>`:''}<b lang="en">${esc(d[0])}</b><small class="e">${esc(d[1])}</small><small>${esc(d[2])}</small></span></button><button class="jp" data-a="jpl" data-k="${i}" data-id="${s.id}">日本読みで聞く<small>${esc(d[4])}</small></button></div>`).join('')}
<h2>なんでそうなる？</h2><ul class="why">${s.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>
<h2>似ている文</h2>${s.p=='k'?`<p class="sub">もとのせりふは「${esc(s.d[s.x.k][0])}」</p>`:''}${s.x.v.map((v,i)=>`<button class="snd" data-a="sim" data-k="v${i}" data-id="${s.id}">${PL}<span><b lang="en" style="word-break:normal">${esc(v[0])}</b><small class="e">${esc(v[1])}</small><small>${esc(v[2])}</small></span></button>`).join('')}${me(s,r)}</div>`;
const explain=()=>{const S=D.ses,s=by(S.ids[S.i]);S.step=3;save();show(top(S)+`<div class="in">${(s.c?tcard:card)(s,S.ans.at(-1))}<button class="big main" style="margin-top:12px" data-a="nexts">${S.i+1<S.ids.length?'次の文へ':'結果を見る'}</button></div>`,'quiz')};
const line=(s,k)=>{const o=opt(s,k);return `・${o.en}／${o.nv}／${o.ja}`};
const ansT=r=>r?`
私の答え（${md(r.t)}）
${r.a.map((x,i)=>{const p=Object.entries(x.pl||{}).map(([k,n])=>SP[k]+n+'回').join('・');return `${lab(r,i)}：${mark(x)}${x.k<0?'':' '+opt(by(r.id),x.k,isQ(by(r.id),r.m,i))[fld(r,i)]}${p?`（再生 ${p}）`:''}`}).join('\n')}
`:'';
const c1=s=>{const r=last(s.id);if(s.c)return `【英語リスニング 問題${no(s.id)} ${PAT[s.p][0]}】
場面：${s.sc}「${s.nv}」

${s.d.map(d=>`${s.p=='k'?(d[5]=='F'?'女性':'男性')+'：':'英文：'}${d[0]}
　日本読み：${d[4]}
　ネイティブ読み：${d[1]}
　意味：${d[2]}`).join('\n')}

問題：${s.q}
正解：${s.a[0]}
外れ：${s.a.slice(1).join('／')}

似ている文（もと：${s.d[s.x.k][0]}）
${s.x.v.map(v=>`・${v[0]}／${v[1]}／${v[2]}`).join('\n')}

解説：
${s.why.map(w=>'・'+w).join('\n')}
${ansT(r)}
質問：`;return `【英語リスニング 問題${no(s.id)}】
英文：${plain(s.en)}
日本読み：${s.jp}
ネイティブ読み：${s.nv}
意味：${s.ja}
音のパターン：${PAT[s.p][0]}
解説：
${s.why.map(w=>'・'+w).join('\n')}

だれの話？ 聞き分け
${whos(s).slice(1).map(k=>line(s,k)).join('\n')}

似ている音
${sims(s).map(k=>line(s,k)).join('\n')}
${r?`
私の答え（${md(r.t)}）
${r.a.map((x,i)=>{const p=Object.entries(x.pl||{}).map(([k,n])=>SP[k]+n+'回').join('・');return `${lab(r,i)}：${mark(x)}${x.k<0?'':' '+opt(s,x.k,isQ(s,r.m,i))[fld(r,i)]}${p?`（再生 ${p}）`:''}`}).join('\n')}
`:''}
質問：`};

/* 集計 */
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'–';
const stat=L=>{const N=L.filter(r=>!r.m),dr=L.filter(r=>r.m=='d'),lo=L.filter(r=>r.m=='l'),im=L.filter(r=>r.m=='i'),st=[0,1,2].map(i=>N.filter(r=>r.a[i].k<0).length),pa={},mi={};let un=0,wh=0;
 for(const r of L){const s=by(r.id);if(!s)continue;const p=pa[s.p]??=[0,0];p[1]++;if(r.a[0].k<0)p[0]++;r.a.forEach((x,i)=>{if(x.u)un++;if(x.k>=0){if(!s.c&&who(s.d[x.k]))wh++;const f=fld(r,i),q=isQ(s,r.m,i),m=`${q?s.nv+'：':''}${opt(s,-1,q)[f]} → ${opt(s,x.k,q)[f]}`;mi[m]=(mi[m]||0)+1}})}
 return{n:L.length,nn:N.length,dn:dr.length,dk:dr.filter(r=>r.a[0].k<0).length,in:im.length,ik:im.filter(r=>r.a[0].k<0).length,ln:lo.length,lk:lo.filter(r=>r.a[0].k<0).length,st,pa,un,wh,mi:Object.entries(mi).sort((a,b)=>b[1]-a[1]).slice(0,5),bad:[...new Set(L.filter(r=>r.a.some(x=>x.k>=0||x.u)).map(r=>r.id))].filter(by)}};
const c2=(L,name)=>{const x=stat(L);return `【Linkish 学習結果 ${name}】
解いた文：${x.n}
${[...(x.nn?STEP.map((n,i)=>`${n}：${pct(x.st[i],x.nn)}`):[]),...(x.dn?[`ドラマモード（音→意味）：${pct(x.dk,x.dn)}（${x.dk}/${x.dn}）`]:[]),...(x.in?[`すぐ意味（音→意味）：${pct(x.ik,x.in)}（${x.ik}/${x.in}）`]:[]),...(x.ln?[`${LONG}：${pct(x.lk,x.ln)}（${x.lk}/${x.ln}）`]:[])].join('\n')}
自信なし：${x.un}回
人の聞き間違い（you / he / she など）：${x.wh}回

音のパターン別（聞き取りの正解率）
${Object.entries(x.pa).map(([p,[a,b]])=>`・${PAT[p][0]}：${pct(a,b)}（${a}/${b}）`).join('\n')}
${x.mi.length?`
よくある間違い（正解 → 選んだ答え）
${x.mi.map(([m,n])=>`・${m}（${n}回）`).join('\n')}
`:''}${x.bad.length?`
間違えた・自信なしの問題
${x.bad.map(i=>`・${no(i)} ${plain(by(i).en)}（${by(i).nv}）`).join('\n')}
`:''}
お願い：この結果から苦手な音を分析して、次の練習を提案して。`};
const nums=x=>(x.nn?`<div class="num">${STEP.map((n,i)=>`<div><b>${pct(x.st[i],x.nn)}</b>${n}</div>`).join('')}</div>`:'')+(x.dn?`<div class="num one"><div><b>${pct(x.dk,x.dn)}</b>ドラマモード（音→意味）</div></div>`:'')+(x.in?`<div class="num one"><div><b>${pct(x.ik,x.in)}</b>すぐ意味（音→意味）</div></div>`:'')+(x.ln?`<div class="num one"><div><b>${pct(x.lk,x.ln)}</b>${LONG}</div></div>`:'');
const items=l=>l.map(s=>`<button class="item" data-a="open" data-id="${s.id}"><b>${esc(s.nv)}</b><span lang="en">${esc(plain(s.en))}</span></button>`).join('');
const result=()=>{const S=D.ses,x=stat(S.ans);D.last={ans:S.ans};D.ses=null;save();show(`<header class="hero"><h1 style="font-size:36px">おつかれさま！</h1><p>${x.bad.length?`${x.bad.length}文を、明日以降の復習に入れたよ。`:'全部聞き取れたよ。'}</p></header><div class="in"><h2>今回の正解率</h2>${nums(x)}${x.bad.length?`<h2>もう一度見ておきたい文</h2>${items(x.bad.map(by))}`:''}<button class="line" style="width:100%;margin-top:20px" data-a="c2">結果をコピー（AIに相談用）</button><div class="row" style="margin-top:8px"><button class="big main" data-a="start" data-p="${S.p||''}">次の5文へ</button></div></div>`,'home')};

/* 画面 */
let off='';const home=keep=>{const y=scrollY,S=D.ses,kd=D.kd||'',lv=D.lv||'',cnt=p=>{const l=DATA.filter(s=>kin(s,p));return[l.filter(s=>D.sr[s.id]).length,l.length]};
 const card=(g,k,on,h)=>`<button class="ch" data-${g}="${k}" role="radio" aria-checked="${on}"><i class="dot"></i><span>${h}</span></button>`;
 show(`<header class="hero"><h1><span>Linkish<svg viewBox="0 0 232 26" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="#141414" stroke-width="5" stroke-linecap="round"><path d="M5 6Q60 32 114 6M118 6Q172 32 227 6"/></svg></span></h1>${S?`<div class="side"><button class="big" data-a="resume">続きから（${S.i+1}問目）</button></div>`:'<p style="margin-top:8px">つながって聞こえる英語に、耳を慣らす練習。</p>'}</header>
 <div class="in"><div class="setup"><h2 id="q1">何を聞く？</h2><div class="kinds" role="radiogroup" aria-labelledby="q1">${Object.entries(KIND).map(([k,[a,b]])=>card('kd',k,kd==k,`<b>${a}</b><small>${b}</small><small>${cnt(k).join(' / ')}</small>`)).join('')}</div>
 <h2 id="q2">どう答える？</h2><div class="modes" role="radiogroup" aria-labelledby="q2">${Object.entries(MODE).map(([k,[a,b,c]])=>card('lv',k,lv==k,`<b>${a}</b><em>${b}</em><small>${c}</small>`)).join('')}</div>
 <div class="go"><button class="big main" data-a="start">${KIND[kd][0]}・${MODE[lv][0]}で5問はじめる</button></div></div>
 <div class="num" style="margin-top:28px"><div><b>${due().length}</b>今日の復習</div><div><b>${fresh().length}</b>まだの問題</div><div><b>${DATA.filter(s=>D.sr[s.id]?.b>=3).length}</b>覚えた問題</div></div>
 <h2>苦手な音だけ練習</h2><p class="sub" style="margin:-4px 0 10px">押すとすぐ、「${MODE[lv][0]}」で始まる。</p>${[...'tldsm'].map(p=>{const[a,b]=PAT[p],[k,l]=cnt(p);return `<button class="pat" data-a="start" data-p="${p}"><b>${a}</b><span class="sub">${b}</span><span class="n">${k}/${l}</span><span class="bar"><i style="width:${k/l*100}%"></i></span></button>`}).join('')}
 <p class="foot sub"><span id="off">${off}</span><br>バージョン ${VERSION}　音声はAIの声。文はすべてオリジナル。</p></div>`,'home');if(keep===1)scrollTo(0,y)};
const list=()=>show(`<div class="in" style="padding-top:calc(8px + env(safe-area-inset-top,0px))">${Object.entries(PAT).map(([p,[a]])=>`<h2>${a}</h2>${items(DATA.filter(s=>s.p==p))}`).join('')}</div>`,'list');
let back=list;const open1=s=>{const y=scrollY,from=$('#nav [aria-current]')?.dataset.go;back=()=>{({home,list,log})[from=='home'?'home':from||'list']();scrollTo(0,from=='home'?0:y)};load(s).catch(()=>{});show(`<div class="in" style="padding-top:calc(8px + env(safe-area-inset-top,0px))"><button data-a="back" style="padding-left:0;font-weight:700">戻る</button>${(s.c?tcard:card)(s,last(s.id))}</div>`,from)};
let per=7;const logs=()=>per?D.log.filter(r=>day(r.t)>day()-per):D.log,pn=()=>per==1?md(Date.now()):per?`${md(Date.now()-(per-1)*864e5)}〜${md(Date.now())}`:'全期間';
const log=()=>{const L=logs(),x=stat(L);show(`<div class="in" style="padding-top:calc(8px + env(safe-area-inset-top,0px))"><h2>記録</h2><div class="seg s2">${[[1,'今日'],[7,'7日間'],[0,'全部']].map(([k,n])=>`<button data-per="${k}" aria-pressed="${per==k}">${n}</button>`).join('')}</div>
 ${x.n?`<p style="margin:16px 0 10px"><b>${x.n}文</b>を練習した。段階ごとの正解率はこう。</p>${nums(x)}<h2>パターン別の聞き取り</h2>${Object.entries(x.pa).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).map(([p,[a,b]])=>`<div class="pat"><b>${PAT[p][0]}</b><span class="sub">${b}文中 ${a}文</span><span class="n">${pct(a,b)}</span><span class="bar"><i style="width:${a/b*100}%"></i></span></div>`).join('')}
 ${x.mi.length?`<h2>よくある間違い</h2><ul class="res copyable">${x.mi.map(([m,n])=>`<li><span>${esc(m)}</span><b>${n}回</b></li>`).join('')}</ul>`:''}<button class="big main" style="margin-top:20px" data-a="c3">この期間の結果をコピー</button>${x.bad.length?`<h2>間違えた・自信なしの文</h2>${items(x.bad.map(by))}`:''}`
 :'<p style="margin-top:20px">この期間の記録はまだないよ。5文練習すると、ここに苦手な音が出る。</p>'}</div>`,'log')};

/* 操作 */
const curS=()=>by(D.ses.ids[D.ses.i]);
const act={start:b=>{const p=b.dataset.p??D.kd??'';start(pick(p),p)},
 resume:()=>D.ses.step==3?explain():(quiz(),D.ses.got==null&&hit(curS())),quit:()=>{stop();home();toast('途中から再開できるよ。')},
 hear:()=>hit(curS()),fix:()=>D.ses.sel!=null&&answer(D.ses.sel),uns:b=>{D.ses.uns=+!D.ses.uns;b.setAttribute('aria-pressed',!!D.ses.uns);save()},
 cmpng:b=>play(curS(),curS().c?'v'+D.ses.got:D.ses.got,b),cmpok:b=>play(curS(),tgt(curS()),b),whole:b=>play(curS(),-1,b),
 next:()=>{stop();const S=D.ses;if(S.step<2){S.step++;turn(1)}else explain()},
 nexts:()=>{stop();const S=D.ses;if(++S.i<S.ids.length){S.step=S.m?2:0;S.cur=[];turn(1)}else result()},
 nat:b=>play(by(b.dataset.id),-1,b),jpn:b=>sayJa(by(b.dataset.id).jp,b),seq:b=>{const s=by(b.dataset.id);seq(s,whos(s))},jpl:b=>sayJa(by(b.dataset.id).d[b.dataset.k][4],b),sim:b=>{const k=b.dataset.k;play(by(b.dataset.id),k[0]=='v'?k:+k,b)},
 c1:b=>copy(c1(by(b.dataset.id)),'コピーしたよ。貼って、最後に質問を書いてね。'),
 c2:()=>copy(c2(D.last.ans,md(Date.now())),'結果をコピーしたよ。'),c3:()=>copy(c2(logs(),pn()),'結果をコピーしたよ。'),
 open:b=>{stop();open1(by(b.dataset.id))},back:()=>{stop();back()},upd:()=>{wait?.postMessage('skip')}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;unlock();const d=b.dataset;
 if(d.go){stop();({home,list,log})[d.go]()}
 else if(d.o)choose(+d.o);
 else if(d.lv!=null||d.kd!=null){const g=d.lv!=null?'lv':'kd';D[g]=d[g];save();home(1);$(`[data-${g}="${d[g]}"]`).focus({preventScroll:true})}
 else if(d.sp){D.sp=d.sp;save();$$('[data-sp]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.sp==D.sp));if($('.play'))hit(curS());else{const n=$('[data-a=nat]');if(n)act.nat(n)}}
 else if(d.per){per=+d.per;log()}
 else act[d.a]?.(b)});
sy?.getVoices();

/* 圏外用の保存と更新 */
// 古い版のまま音声がサーバーから消えていたら、自分で新しい版に切り替える（途中の練習は保存済み）
const renew=async()=>{toast('新しい版に切り替えるね。少し待って。');try{const r=await navigator.serviceWorker.getRegistration();if(!wait)await r.update();for(let i=0;i<40&&!wait&&!r.waiting;i++)await new Promise(f=>setTimeout(f,250));const w=wait||r.waiting;if(w)return w.postMessage('skip')}catch{}toast('音が見つからなかった。アプリを閉じて、開き直してみて。')};
let wait=null;const upd=()=>{if(wait&&!$('.upd')&&!document.body.classList.contains('quiz'))app.insertAdjacentHTML('afterbegin','<div class="upd"><div class="in"><span>新しい版があるよ</span><button data-a="upd">更新する</button></div></div>')};
const say=t=>{off=t;const e=$('#off');if(e)e.textContent=t};
const keep=async()=>{const c=await cacheP;if(!c||!navigator.serviceWorker?.controller&&!(await navigator.serviceWorker?.getRegistration()))return say('このページは電波のあるところで使ってね。');
 try{const want=new Set(DATA.map(s=>new URL(url(s),location).href));let n=0;
 for(const s of DATA){if(!await c.match(url(s)))await raw(url(s));n++;if(n%5==0||n==DATA.length)say(`音声を保存中 ${n}/${DATA.length}`)}for(const r of await c.keys())if(!want.has(r.url))await c.delete(r);say('音声は全部保存したよ。圏外でも使える。');navigator.storage?.persist?.()}catch{say('音声の保存が途中だよ。電波のあるところで開き直してね。')}};
home();
(async()=>{try{const r=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});const w=x=>{if(x&&navigator.serviceWorker.controller){wait=x;upd()}};w(r.waiting);
 r.addEventListener('updatefound',()=>{const n=r.installing;n.addEventListener('statechange',()=>n.state=='installed'&&w(n))});
 let had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)location.reload();had=true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}catch{}keep()})();
addEventListener('claude:export',e=>e.detail.setRows?.('#app',DATA.map(s=>(s.c?{番号:no(s.id),英文:s.d.map(d=>d[0]).join(' / '),ネイティブ読み:s.d.map(d=>d[1]).join(' / '),日本読み:s.d.map(d=>d[4]).join(' / '),意味:s.d.map(d=>d[2]).join(' / '),解説:s.why.join(' / ')}:{番号:no(s.id),英文:plain(s.en),ネイティブ読み:s.nv,日本読み:s.jp,意味:s.ja,解説:s.why.join(' / ')}))));
}
