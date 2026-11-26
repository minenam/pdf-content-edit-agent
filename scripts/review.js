import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { applyEdit, escape as e, hash } from './model.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'output');
const modes = { student: '학생용', teacher: '교사용' };
const json = async p => JSON.parse(await fs.readFile(p, 'utf8'));
const chrome = process.env.CHROME_PATH || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome');
const style = 'body{margin:0;background:#f6f3ed;color:#203936;font:17px/1.65 system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:30px}h1,h2,h3{line-height:1.25}h1{font-size:34px}small{color:#495d58}a{color:#075f55}article{background:white;border:1px solid #cfdbd7;padding:20px;border-radius:12px;margin:16px 0}button{font:inherit;padding:6px 18px;border:1px solid #456;background:white;cursor:pointer}button[aria-pressed=true]{background:#194f49;color:white}.pair{display:grid;grid-template-columns:1fr 1fr;gap:15px}figure{margin:0}img{width:100%;border:1px solid #ddd}code{overflow-wrap:anywhere}del{background:#ffe3de}ins{background:#d2ede1}';
function html(title, contents) {
  return '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+e(title)+'</title><style>'+style+'</style><main>'+contents+'</main></html>';
}
function worksheet(book, mode) {
  return html(book.title, '<style>@page{size:A4;margin:17mm}body,main{background:white;padding:0}section{break-after:page}section:last-child{break-after:auto}h1{margin-top:16mm}p{font-size:20px}.lines{height:42mm;background:repeating-linear-gradient(white 0 11mm,#b8c5c2 11mm 11.3mm)}</style>'+
    book.items.map((item,i)=>'<section><small>'+e(book.title)+' · '+modes[mode]+' · '+(i+1)+'쪽</small><h1>'+e(item.heading)+'</h1><p>'+e(item.passage)+'</p><hr><h2>생각해 보기</h2><p>'+e(item.question)+'</p>'+
      (mode==='teacher'?'<h3>예시 답안</h3><p>'+e(item.answer)+'</p>':'<div class="lines"></div>')+'</section>').join(''));
}
async function render(page, dir, book, mode, version) {
  const prefix = version+'-'+mode;
  const pdf = path.join(dir,prefix+'.pdf');
  await page.setContent(worksheet(book,mode));
  await page.evaluate(()=>document.fonts.ready.then(()=>null));
  await page.pdf({path:pdf,preferCSSPageSize:true,printBackground:true});
  const pages = execFileSync('pdftotext',['-layout',pdf,'-'],{encoding:'utf8'}).split('\f');
  if (!pages.at(-1).trim()) pages.pop();
  if (pages.length!==book.items.length) throw new Error('쪽수가 달라졌습니다. 긴 문구의 배치를 확인하세요.');
  const compact = s=>s.replace(/\s/g,'');
  for (const [i,item] of book.items.entries()) {
    const fields = [item.heading,item.question,item.passage,...(mode==='teacher'?[item.answer]:[])];
    if (!fields.every(s=>compact(pages[i]).includes(compact(s)))) throw new Error((i+1)+'쪽 PDF 문구 검증 실패');
  }
  execFileSync('pdftoppm',['-png','-r','90',pdf,path.join(dir,prefix)]);
  return hash(await fs.readFile(pdf));
}
function view(data) {
  const {number,request,title,edit,page,changed}=data;
  return html(title,'<small>표현활동지 검토 · '+number+'차</small><h1>'+e(title)+'</h1><article><b>접수한 문의</b><p>'+e(request)+'</p></article><h2>'+page+'쪽 수정 문구</h2><p><del>'+e(edit.before)+'</del> → <ins>'+e(edit.after)+'</ins></p>'+
    Object.entries(modes).map(([key,label])=>'<button aria-pressed="'+(key==='student')+'" data-tab="'+key+'">'+label+'</button>').join(' ')+
    Object.entries(modes).map(([key,label])=>'<section data-panel="'+key+'" '+(key==='teacher'?'hidden':'')+'><p>'+label+' · 그림이 달라진 쪽 '+(changed[key].join(', ')||'없음')+'</p><div class="pair">'+['before','after'].map((v,i)=>'<figure><figcaption>'+['수정 전','수정 후보'][i]+' · <a href="'+v+'-'+key+'.pdf">전체 PDF</a></figcaption><img src="'+v+'-'+key+'-'+page+'.png" alt="'+label+' '+page+'쪽"></figure>').join('')+'</div></section>').join('')+
    '<script>for(const b of document.querySelectorAll("button"))b.onclick=()=>{for(const t of document.querySelectorAll("button"))t.setAttribute("aria-pressed",String(t===b));for(const p of document.querySelectorAll("[data-panel]"))p.hidden=p.dataset.panel!==b.dataset.tab}</script>');
}
async function rounds() {
  return (await fs.readdir(out)).filter(s=>/^round-[1-9]\d*$/.test(s)).map(s=>Number(s.slice(6))).sort((a,b)=>a-b);
}
async function history() {
  const entries=[];
  for(const n of await rounds()) {
    const dir=path.join(out,'round-'+n);
    const d=await json(path.join(dir,'review.json'));
    const approval=await json(path.join(dir,'approval.json')).catch(err=>{if(err.code==='ENOENT') return null; throw err});
    entries.push('<article><h2><a href="round-'+n+'/review.html">'+n+'차 · '+e(d.title)+'</a></h2><p>'+e(d.request)+'</p><p>'+e(d.edit.before)+' → '+e(d.edit.after)+'</p><strong>'+(approval?'검토 완료 · 서비스 반영 전':'검토 대기')+'</strong>'+
      (approval?'<p>'+e(approval.time)+'</p>'+Object.entries(modes).map(([k,label])=>'<p>'+label+' SHA-256<br><code>'+approval.hashes[k]+'</code></p>').join(''):'')+'</article>');
  }
  const target=path.join(out,'index.html'); await fs.writeFile(target+'.tmp',html('검토 이력','<h1>검토 이력</h1>'+entries.reverse().join('')));await fs.rename(target+'.tmp',target);
}
async function prepare(editFile,requestFile) {
  const source=await json(path.join(root,'sample/worksheet.json'));
  const edit=await json(editFile);
  const request=(await fs.readFile(requestFile,'utf8')).trim();
  const candidate=applyEdit(source,edit);
  const number=((await rounds()).at(-1)||0)+1;
  const dir=await fs.mkdtemp(path.join(out,'.build-'));
  try {
    const browser=await puppeteer.launch({executablePath:chrome,headless:true});
    const hashes={},changed={};
    try {
      const page=await browser.newPage();
      for(const mode of Object.keys(modes)) {
        await render(page,dir,source,mode,'before');
        hashes[mode]=await render(page,dir,candidate,mode,'after');
        changed[mode]=[];
        for(let i=1;i<=source.items.length;i++){
          const read=v=>fs.readFile(path.join(dir,v+'-'+mode+'-'+i+'.png'));
          if (!(await read('before')).equals(await read('after'))) changed[mode].push(i);
        }
      }
    } finally {await browser.close()}
    const data={number,request,title:source.title,edit,page:source.items.findIndex(i=>i.id===edit.itemId)+1,changed,hashes};
    await fs.writeFile(path.join(dir,'review.json'),JSON.stringify(data,null,2));
    await fs.writeFile(path.join(dir,'review.html'),view(data));
    await fs.rename(dir,path.join(out,'round-'+number));
    await history(); console.log(path.join(out,'round-'+number,'review.html'));
  } finally {await fs.rm(dir,{recursive:true,force:true})}
}
async function approve(n){
  if(!n||n!==(await rounds()).at(-1)) throw new Error('최신 회차 번호를 확인하세요.');
  const dir=path.join(out,'round-'+n);const d=await json(path.join(dir,'review.json'));
  for(const k of Object.keys(modes)) if(hash(await fs.readFile(path.join(dir,'after-'+k+'.pdf')))!==d.hashes[k]) throw new Error('검토 이후 PDF가 변경됐습니다.');
  const target=path.join(dir,'approval.json');const tmp=path.join(dir,'.approval.tmp');
  await fs.writeFile(tmp,JSON.stringify({number:n,time:new Date().toISOString(),hashes:d.hashes},null,2));
  try{await fs.link(tmp,target)}catch(err){if(err.code!=='EEXIST')throw err}finally{await fs.unlink(tmp)}
  await history();console.log(path.join(out,'index.html'));
}
const [cmd,arg,requestFile]=process.argv.slice(2);
await fs.mkdir(out,{recursive:true});
const lock=path.join(out,'.lock');
await fs.mkdir(lock);
try{
  if(cmd==='prepare') await prepare(arg||path.join(root,'sample/edit.json'),requestFile||path.join(root,'sample/request.txt'));
  else if(cmd==='approve') await approve(Number(arg));
  else throw new Error('prepare 또는 approve 명령을 사용하세요.');
}finally{await fs.rmdir(lock)}
