(function(root){
'use strict';
const ownKeys=['home','radar','concept796','plot','map30','cad29','eng','vk31','portfolio','reports','wizard','opt49','history50','ready53'], managerKeys=['home','radar','concept796','plot','eng','portfolio','reports','wizard','history50','ready53','registry'];
const engineeringRoutes={ids:['gipland','cad29','wizard'],land:['radar','plot','map30','geometry','concept796'],tep:['calc','planning','opt49','land','compare','reverse','economic'],network:['eng','gipeng','vk31','engineering','electric'],release:['ready53','reports','history50','audit','norms','giprules','workflow','gipreport','registry','portfolio','standards']};
const ownPage=k=>ownKeys.includes(k),managerPage=k=>managerKeys.includes(k);
const known=k=>managerPage(k)||Object.values(engineeringRoutes).flat().includes(k);
const roleFor=(mode,k)=>!!mode||!managerPage(k);
function bossPage(k){if(managerPage(k))return k;if(engineeringRoutes.ids.includes(k)||engineeringRoutes.land.includes(k))return 'plot';if(engineeringRoutes.network.includes(k))return 'eng';if(engineeringRoutes.release.includes(k))return 'ready53';return 'home'}
const api={ownPage,managerPage,known,roleFor,bossPage,engineeringRoutes};if(typeof module==='object')module.exports=api;else root.Role69=api;
})(globalThis);
