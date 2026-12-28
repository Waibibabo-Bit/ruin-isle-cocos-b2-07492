'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process');
const types={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.wasm':'application/wasm','.bin':'application/octet-stream','.svg':'image/svg+xml'};
function openServer(root,port=0) {
    const base=fs.realpathSync(root);
    if(!fs.existsSync(path.join(base,'index.html'))) throw Error('Web build missing index.html');
    // The loopback server exposes only files in the selected web build.
    const server=http.createServer((req,res)=>{
        try {
            const fail=()=>{res.writeHead(404);res.end();};
            if(!['GET','HEAD'].includes(req.method)||req.headers.host!=='localhost:'+server.address().port) return fail();
            const uri=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
            if(!/^\/[a-zA-Z0-9_.@+/-]*$/.test(uri)||uri.includes('..'))return fail();
            const file=fs.realpathSync(path.join(base,uri==='/'?'index.html':uri));
            if(!file.startsWith(base+path.sep)||!fs.statSync(file).isFile())return fail();
            res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
            if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
        }catch {res.writeHead(404);res.end();}
    });
    return new Promise((resolve,reject)=>{
        server.once('error',reject);
        server.listen(port,'localhost',()=>resolve({server,url:'http://localhost:'+server.address().port+'/'}));
    });
}
module.exports={openServer};
if(require.main===module) {
    const target=process.argv.includes('--starter')?'Starter':'Reference';
    openServer(path.join(__dirname,'Web',target)).then(({url})=>{
        console.log(target+'   '+url+'\nCtrl+C to stop the local server.');
        if(process.argv.includes('--open')&&process.platform==='win32') {
            spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('Open the local URL above.'));
        }
    }).catch(e=>{console.error(e.message);process.exitCode=1;});
}
