const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1080,height:1920}});
 p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('file://'+__dirname+'/index.html'); await p.evaluate(()=>window.ready);
 const info=await p.evaluate(()=>({T:TOTAL,E:EVENTS}));
 require('fs').writeFileSync('events.json',JSON.stringify(info));
 for(let f=0;f<info.T;f++){await p.evaluate(f=>setFrame(f),f); await p.screenshot({path:`frames/f${String(f).padStart(4,'0')}.png`});}
 console.log('done',info.T);
 await b.close();})();
