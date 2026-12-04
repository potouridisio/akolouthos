// Ροή μιας σελίδας DCS: μία γραμμή ανά <tr> της ελληνικής στήλης: [κλάση] {κλειδί πηγής} κείμενο (μονοτονικό)
const fs=require('fs');const {mono}=require('./mono.cjs');
const h=fs.readFileSync(process.argv[2],'utf8').normalize('NFC').replace(/<script[\s\S]*?<\/script>/g,'');
const out=[];
for(const tr of h.split(/<tr[\s>]/).slice(1)){
  const m=tr.match(/<td class='leftCell'[^>]*>([\s\S]*?)<\/td>/);if(!m)continue;const c=m[1];
  const ps=[...c.matchAll(/<p class='([^']*)'[^>]*>([\s\S]*?)<\/p>/g)];
  for(const p of ps){
    const keys=[...p[2].matchAll(/data-key='([^']*)'/g)].map(x=>x[1].replace(/_gr_[A-Z]{2}_[a-z]+/,'').replace(/\|.*$/,''));
    const t=mono(p[2].replace(/<span class='(actor|dpriest|ddeacon|dwachoir|apriest|adeacon)'>([\s\S]*?)<\/span>/g,'«$2» ').replace(/<[^>]+>/g,'').replace(/&#xA0;|&nbsp;/g,' ').replace(/\s+/g,' ').trim());
    if(!t)continue;
    out.push(`[${p[1]}] {${[...new Set(keys)].join(',')}} ${t}`);
  }
}
fs.writeFileSync(process.argv[3],out.join('\n'));console.log(out.length);
