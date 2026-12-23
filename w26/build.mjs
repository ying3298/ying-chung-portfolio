// Run node w26/build.mjs from the repository root after homepage changes.
import { readFileSync,writeFileSync } from 'node:fs'
const home=readFileSync('index.html','utf8')
for(const [scene,slug] of Object.entries({snow:'snow-remembers',tree:'collective-tree',pond:'frozen-pond',words:'snow-words',flakes:'someone-was-here'})){
 const title=({words:'Words Wearing Snow',pond:'A Frozen Pond',tree:'A Collective Christmas Tree',flakes:'Someone Was Here',snow:'Snow Remembers'})[scene]
 const result=home.replace(/<title>.*?<\/title>/,'<link rel="modulepreload" href="w26/'+scene+'.js"><link rel="modulepreload" href="w26/core.js"><link rel="stylesheet" href="w26/type.css"><meta name="robots" content="noindex,nofollow">\n<title>'+title+' · Ying Chung</title>')
 .replace('autoplay:true','autoplay:false')
 .replace('<body data-theme','<body data-winter="'+scene+'" data-theme')
 .replace('load();\n})();',`window.playTrace=s=>startQueue([s],0);
window.traceTrack=()=>playing&&Q?Q.list[Q.i]:null;
window.winterSongs=()=>songs;
load();
})();`)
 .replace('</body>',`<style>#winter{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
body[data-winter] :focus-visible{outline:2px solid currentColor;outline-offset:4px}
</style>
<script type="module" src="w26/core.js"></script>
</body>`)
 if(!result.includes('window.winterSongs'))throw Error('Check archive integration')
 writeFileSync(slug+'.html',result)
}
