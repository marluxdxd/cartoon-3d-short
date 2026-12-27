const fs=require('fs'),path=require('path');
for (const f of process.argv.slice(2)) { const b=fs.readFileSync(f); const len=b.readUInt32LE(12); const j=JSON.parse(b.slice(20,20+len).toString());
 let mn=[1e9,1e9,1e9], mx=[-1e9,-1e9,-1e9]; for (const m of j.meshes) for (const p of m.primitives) { const a=j.accessors[p.attributes.POSITION]; if(a.min){ for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],a.min[i]); mx[i]=Math.max(mx[i],a.max[i]);} } }
 const h=mx[1]-mn[1]; console.log(path.basename(f), 'w', (mx[0]-mn[0]).toFixed(2), 'h', h.toFixed(2), 'd', (mx[2]-mn[2]).toFixed(2), 'ratio w/h', ((mx[0]-mn[0])/h).toFixed(2), 'd/h', ((mx[2]-mn[2])/h).toFixed(2)); }
