(function(root){
'use strict';
const G=typeof module==='object'?require('./gip-engine.js'):root.GIPEngine;
const n=x=>{if(typeof x==='string'){x=x.trim();if(/[ \u00a0\u202f]/.test(x)&&!/^[−-]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?$/.test(x))return null;x=x.replace(/[ \u00a0\u202f]/g,'').replace(',','.');if(!/^\d+(?:\.\d+)?$/.test(x))return null;x=Number(x)}return typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER?x:null};
const pos=x=>n(x)>0?n(x):null, int=x=>Number.isSafeInteger(n(x))?n(x):null, known=x=>x!==null&&Number.isFinite(x), sum=xs=>xs.every(known)?xs.reduce((a,b)=>a+b,0):null, txt=x=>typeof x==='string'&&x.trim().length>0;
const refs={e:'СП 256.1325800.2016 изм. 1–9, пп. 7.1.2, 7.1.9, 7.1.10, табл. 7.1, 7.5а',w:'СП 30.13330.2020 изм. 1–5, табл. А.2',peak:'СП 30.13330.2020 пп. 5.2–5.4, прил. Б, формула (2)',sewer:'СП 32.13330.2018 изм. 1–5, п. 5.1.2; СП 30.13330.2020',rain:'СП 32.13330.2018 изм. 1–5, прил. Ж, пп. Ж.1, Ж.2, Ж.5, формула (Ж.1), табл. Ж.6–Ж.7',heat:'СП 60.13330.2020 изм. 1–6, прил. А, п. А.1; СП 50.13330.2024; СП 131.13330.2025',fire:'СП 8.13130.2020 изм. 1, табл. 2, п. 5.17',vpv:'СП 10.13130.2020 изм. 1, пп. 6.1.23, 7.6, табл. 7.1',aup:'СП 485.1311500.2020 изм. 1–2, пп. 6.1.4–6.1.5, табл. 6.1, прил. Б',smoke:'СП 7.13130.2013 изм. 1–3, разд. 7',gas:'СП 62.13330.2011 изм. 1–4; паспорт оборудования, теплота сгорания по данным поставщика'};
function regionFactor(region){if(/Тверск|Владимирск|Ярославск/i.test(region||''))return .81;if(/Вологодск|Нижегородск|Саратовск|Самарск/i.test(region||''))return .91;return null;}
const fireRates=[[10,10,15,20,25,30,35,40],[10,15,15,20,25,30,35,40],[null,20,20,25,30,35,40,45],[null,null,20,25,30,35,50,60],[null,null,60,80,90,100,100,100]];
function fire(f,v){f=int(f);v=pos(v);if(!f||!v)return null;const i=[2,12,16,25,Infinity].findIndex(x=>f<=x),j=[1000,5000,25000,50000,150000,300000,800000,Infinity].findIndex(x=>v<=x);return fireRates[i][j];}
// СП 30, табл. Б.2: 581 числовая пара, извлечены из предоставленной редакции, стр. 83–85.
const b2=[[0.015,0.202],[0.016,0.205],[0.017,0.207],[0.018,0.21],[0.019,0.212],[0.02,0.215],[0.021,0.217],[0.022,0.219],[0.023,0.222],[0.024,0.224],[0.025,0.226],[0.026,0.228],[0.027,0.23],[0.028,0.233],[0.029,0.235],[0.03,0.237],[0.031,0.239],[0.032,0.241],[0.033,0.243],[0.034,0.245],[0.035,0.247],[0.036,0.249],[0.037,0.25],[0.038,0.252],[0.039,0.254],[0.04,0.256],[0.041,0.258],[0.042,0.259],[0.043,0.261],[0.044,0.263],[0.045,0.265],[0.046,0.266],[0.047,0.268],[0.048,0.27],[0.049,0.271],[0.05,0.273],[0.052,0.276],[0.054,0.28],[0.056,0.283],[0.058,0.286],[0.06,0.289],[0.062,0.292],[0.064,0.295],[0.065,0.298],[0.068,0.301],[0.07,0.304],[0.072,0.307],[0.074,0.309],[0.076,0.312],[0.078,0.315],[0.08,0.318],[0.082,0.32],[0.084,0.323],[0.086,0.326],[0.088,0.328],[0.09,0.331],[0.092,0.333],[0.094,0.336],[0.096,0.338],[0.098,0.341],[0.1,0.343],[0.105,0.349],[0.11,0.355],[0.115,0.361],[0.12,0.367],[0.125,0.373],[0.13,0.378],[0.135,0.384],[0.14,0.389],[0.145,0.394],[0.15,0.399],[0.155,0.405],[0.16,0.41],[0.165,0.415],[0.17,0.42],[0.175,0.425],[0.18,0.43],[0.185,0.435],[0.19,0.439],[0.195,0.444],[0.2,0.449],[0.21,0.458],[0.22,0.467],[0.23,0.476],[0.24,0.485],[0.25,0.493],[0.26,0.502],[0.27,0.51],[0.28,0.518],[0.29,0.526],[0.3,0.534],[0.31,0.542],[0.32,0.55],[0.33,0.558],[0.34,0.565],[0.35,0.573],[0.36,0.58],[0.37,0.588],[0.38,0.595],[0.39,0.602],[0.4,0.61],[0.41,0.617],[0.42,0.624],[0.43,0.631],[0.44,0.638],[0.45,0.645],[0.46,0.652],[0.47,0.658],[0.48,0.665],[0.49,0.672],[0.5,0.678],[0.52,0.692],[0.54,0.704],[0.56,0.717],[0.58,0.73],[0.6,0.742],[0.62,0.755],[0.64,0.767],[0.66,0.779],[0.68,0.791],[0.7,0.803],[0.72,0.815],[0.74,0.826],[0.76,0.838],[0.78,0.849],[0.8,0.86],[0.82,0.872],[0.84,0.883],[0.86,0.894],[0.88,0.905],[0.9,0.916],[0.92,0.927],[0.94,0.937],[0.96,0.948],[0.98,0.959],[1.0,0.969],[1.05,0.995],[1.1,1.021],[1.15,1.046],[1.2,1.071],[1.25,1.096],[1.3,1.12],[1.35,1.144],[1.4,1.168],[1.45,1.191],[1.5,1.215],[1.55,1.238],[1.6,1.261],[1.65,1.283],[1.7,1.306],[1.75,1.328],[1.8,1.35],[1.85,1.372],[1.9,1.394],[1.95,1.416],[2.0,1.437],[2.1,1.479],[2.2,1.521],[2.3,1.563],[2.4,1.604],[2.5,1.644],[2.6,1.684],[2.7,1.724],[2.8,1.763],[2.9,1.802],[3.0,1.84],[3.1,1.879],[3.2,1.917],[3.3,1.954],[3.4,1.991],[3.5,2.029],[3.6,2.065],[3.7,2.102],[3.8,2.138],[3.9,2.174],[4.0,2.21],[4.1,2.246],[4.2,2.281],[4.3,2.317],[4.4,2.352],[4.5,2.386],[4.6,2.421],[4.7,2.456],[4.8,2.49],[4.9,2.524],[5.0,2.558],[5.1,2.592],[5.2,2.626],[5.3,2.66],[5.4,2.693],[5.5,2.726],[5.6,2.76],[5.7,2.793],[5.8,2.826],[5.9,2.858],[6.0,2.891],[6.1,2.924],[6.2,2.956],[6.3,2.989],[6.4,3.021],[6.5,3.053],[6.6,3.085],[6.7,3.117],[6.8,3.149],[6.9,3.181],[7.0,3.212],[7.1,3.244],[7.2,3.275],[7.3,3.307],[7.4,3.338],[7.5,3.369],[7.6,3.4],[7.7,3.431],[7.8,3.462],[7.9,3.493],[8.0,3.524],[8.1,3.555],[8.2,3.585],[8.3,3.616],[8.4,3.646],[8.5,3.677],[8.6,3.707],[8.7,3.738],[8.8,3.768],[8.9,3.798],[9.0,3.828],[9.1,3.858],[9.2,3.888],[9.3,3.918],[9.4,3.948],[9.5,3.978],[9.6,4.008],[9.7,4.037],[9.8,4.067],[9.9,4.097],[10.0,4.126],[10.2,4.185],[10.4,4.244],[10.6,4.302],[10.8,4.361],[11.0,4.419],[11.2,4.477],[11.4,4.534],[11.6,4.592],[11.8,4.649],[12.0,4.707],[12.2,4.764],[12.4,4.82],[12.6,4.877],[12.8,4.934],[13.0,4.99],[13.2,5.047],[13.4,5.103],[13.6,5.159],[13.8,5.215],[14.0,5.27],[14.2,5.326],[14.4,5.382],[14.6,5.437],[14.8,5.492],[15.0,5.547],[15.2,5.602],[15.4,5.657],[15.6,5.712],[15.8,5.767],[16.0,5.821],[16.2,5.876],[16.4,5.93],[16.6,5.984],[16.8,6.039],[17.0,6.093],[17.2,6.147],[17.4,6.201],[17.6,6.254],[17.8,6.308],[18.0,6.362],[18.2,6.415],[18.4,6.469],[18.6,6.522],[18.8,6.575],[19.0,6.629],[19.2,6.682],[19.4,6.734],[19.6,6.788],[19.8,6.84],[20.0,6.893],[21.0,7.156],[21.5,7.287],[22.0,7.417],[22.5,7.547],[23.0,7.677],[23.5,7.806],[24.0,7.935],[24.5,8.064],[25.0,8.192],[25.5,8.32],[26.0,8.447],[26.5,8.575],[27.0,8.701],[27.5,8.828],[28.0,8.955],[28.5,9.081],[29.0,9.207],[29.5,9.332],[30.0,9.457],[30.5,9.583],[31.0,9.707],[31.5,9.832],[32.0,9.957],[32.5,10.08],[33.0,10.2],[33.5,10.33],[34.0,10.45],[34.5,10.58],[35.0,10.7],[35.5,10.82],[36.0,10.94],[36.5,11.07],[37.5,11.31],[38.0,11.43],[38.5,11.56],[39.0,11.68],[39.5,11.8],[40.0,11.92],[40.5,12.04],[41.0,12.16],[41.5,12.28],[42.0,12.41],[42.5,12.53],[43.0,12.65],[43.5,12.77],[44.0,12.89],[44.5,13.01],[45.0,13.13],[45.5,13.25],[46.0,13.37],[46.5,13.49],[47.0,13.61],[47.5,13.73],[48.0,13.85],[48.5,13.97],[49.0,14.09],[49.5,14.2],[50.0,14.32],[51.0,14.56],[52.0,14.8],[53.0,15.04],[54.0,15.27],[55.0,15.51],[56.0,15.74],[57.0,15.98],[58.0,16.22],[59.0,16.45],[60.0,16.69],[61.0,16.92],[62.0,17.15],[63.0,17.39],[64.0,17.62],[65.0,17.85],[66.0,18.09],[67.0,18.32],[68.0,18.55],[69.0,18.79],[70.0,19.02],[71.0,19.25],[72.0,19.48],[73.0,19.71],[74.0,19.94],[75.0,20.18],[76.0,20.41],[77.0,20.64],[78.0,20.87],[79.0,21.1],[80.0,21.33],[81.0,21.56],[82.0,21.69],[83.0,22.02],[85.0,22.48],[86.0,22.71],[87.0,22.94],[88.0,23.17],[89.0,23.39],[90.0,23.62],[91.0,23.85],[92.0,24.08],[93.0,24.31],[94.0,24.54],[95.0,24.77],[96.0,24.99],[97.0,25.22],[98.0,25.45],[99.0,25.68],[100.0,25.91],[102.0,26.36],[104.0,26.82],[106.0,27.27],[108.0,27.72],[110.0,28.18],[112.0,28.63],[114.0,29.09],[116.0,29.54],[118.0,29.89],[120.0,30.44],[122.0,30.9],[124.0,31.35],[126.0,31.8],[128.0,32.25],[130.0,32.7],[132.0,33.15],[134.0,33.6],[136.0,34.06],[138.0,34.51],[140.0,34.96],[142.0,35.41],[144.0,35.86],[146.0,36.31],[148.0,36.76],[150.0,37.21],[152.0,37.66],[154.0,38.11],[158.0,39.01],[160.0,39.46],[162.0,39.91],[164.0,40.35],[166.0,40.8],[168.0,41.25],[170.0,41.7],[172.0,42.15],[174.0,42.6],[176.0,43.05],[178.0,43.5],[180.0,43.95],[182.0,44.4],[184.0,44.84],[186.0,45.29],[188.0,45.74],[190.0,46.19],[192.0,46.64],[194.0,47.09],[196.0,47.54],[198.0,47.99],[200.0,48.43],[205.0,49.49],[210.0,50.59],[215.0,51.7],[220.0,52.8],[225.0,53.9],[230.0,55.0],[235.0,56.1],[240.0,57.19],[245.0,58.29],[250.0,59.38],[255.0,60.48],[260.0,61.57],[265.0,62.66],[270.0,63.75],[275.0,64.85],[280.0,65.94],[285.0,67.03],[290.0,68.12],[295.0,69.2],[300.0,70.29],[305.0,71.38],[315.0,73.55],[320.0,74.63],[325.0,75.72],[330.0,76.8],[335.0,77.88],[340.0,78.96],[345.0,80.04],[350.0,81.12],[355.0,82.2],[360.0,83.28],[365.0,84.36],[370.0,85.44],[375.0,86.52],[380.0,87.6],[385.0,88.67],[390.0,89.75],[395.0,90.82],[400.0,91.9],[405.0,92.97],[410.0,94.05],[415.0,95.12],[420.0,96.2],[425.0,97.27],[430.0,98.34],[435.0,99.41],[440.0,100.49],[445.0,101.56],[450.0,102.63],[455.0,103.7],[460.0,104.77],[465.0,105.84],[470.0,106.91],[475.0,107.98],[480.0,109.05],[485.0,110.11],[490.0,111.18],[495.0,112.25],[500.0,113.32],[505.0,114.38],[510.0,115.45],[515.0,116.52],[520.0,117.58],[525.0,118.65],[535.0,120.78],[540.0,121.84],[545.0,122.91],[550.0,123.97],[555.0,125.04],[560.0,126.1],[565.0,127.16],[570.0,128.22],[575.0,129.29],[580.0,130.35],[585.0,131.41],[590.0,132.47],[595.0,133.54],[600.0,134.6],[605.0,135.66],[610.0,136.72],[615.0,137.78],[620.0,138.84],[625.0,139.9],[630.0,140.96],[635.0,142.02],[640.0,143.08],[645.0,144.14],[650.0,145.2],[655.0,146.25],[660.0,147.31],[665.0,148.37],[670.0,149.43],[675.0,150.49],[685.0,152.6],[690.0,153.66],[695.0,154.72],[700.0,155.77],[705.0,156.83],[710.0,157.89],[715.0,158.94],[720.0,160.0],[725.0,161.06],[730.0,162.11],[735.0,163.17],[740.0,164.22],[745.0,165.28],[755.0,167.39],[760.0,168.44],[765.0,169.5],[770.0,170.55],[775.0,171.6],[780.0,172.66],[785.0,173.71],[790.0,174.76],[795.0,175.82],[800.0,176.87],[810.0,178.98],[820.0,181.08],[830.0,183.19],[840.0,185.29],[850.0,187.39],[860.0,189.49],[870.0,191.6],[880.0,193.7],[890.0,195.7],[900.0,197.9],[910.0,200.0],[920.0,202.1],[930.0,204.2],[940.0,206.3],[950.0,208.39],[960.0,210.49],[970.0,212.59],[980.0,214.68],[990.0,216.78],[1000.0,218.87],[1250.0,271.14],[1600.0,343.9],[2000.0,426.8]];
function alphaB2(N,P){if(!(N>0)||!(P>0&&P<=1)||(P>.1&&N<=200))return null;const np=N*P;if(np<.015)return .2;const row=b2.find(([k])=>k>=np-1e-10);return row?row[1]:null;}
const q0Rates={none:[.2,5],solid:[.3,8.1],gas:[.3,8.7],shower:[.2,8.2],short:[.3,10.3],long:[.3,11.6]};
function waterPeak(x){let q0=pos(x.q0),alpha=pos(x.alpha),N=null,P=null,np=null,mode='Ввод по таблице';if(x.peakMode==='auto'){
const rate=q0Rates[x.waterProfile];N=int(x.fixtures);const U=int(x.people);
if(!rate||!(N>0)||!(U>0)||x.peakHomogeneous!=='yes')return {value:null,q0:null,alpha:null,N,P,np,mode:'Однотипность / N / U не подтверждены'};
q0=rate[0];P=rate[1]*U/(3600*q0*N);np=N*P;alpha=alpha31(N,P,x.alphaMethod);mode=alphaLabel(x);
}
const qmax=pos(x.qmax);return {value:(x.peakMode==='auto'||txt(x.peakRef))&&q0&&alpha&&qmax?Math.max(5*q0*alpha,qmax):null,q0,alpha,N,P,np,mode};}

// Version 0.20. Data from supplied consolidated texts; values beyond tables not extrapolated.
const b1=[[2.0,0.39,0.39,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4],[4.0,0.58,0.62,0.65,0.69,0.72,0.76,0.78,0.8,0.8,0.8],[6.0,0.72,0.78,0.83,0.9,0.97,1.04,1.11,1.16,1.2,1.2],[8.0,0.84,0.91,0.99,1.08,1.18,1.29,1.39,1.5,1.58,1.59],[10.0,0.95,1.04,1.14,1.25,1.38,1.52,1.66,1.81,1.94,1.97],[12.0,1.05,1.15,1.28,1.41,1.57,1.74,1.92,2.11,2.29,2.36],[14.0,1.14,1.27,1.41,1.57,1.75,1.95,2.17,2.4,2.63,2.75],[16.0,1.25,1.37,1.53,1.71,1.92,2.15,2.41,2.69,2.96,3.14],[18.0,1.32,1.47,1.65,1.85,2.09,2.35,2.55,2.97,3.24,3.53],[20.0,1.41,1.57,1.77,1.99,2.25,2.55,2.88,3.24,3.6,3.92],[22.0,1.49,1.67,1.88,2.13,2.41,2.74,3.11,3.51,3.94,4.33],[24.0,1.57,1.77,2.0,2.26,2.57,2.93,3.33,3.78,4.27,4.7],[26.0,1.64,1.86,2.11,2.39,2.73,3.11,3.55,4.04,4.6,5.11],[28.0,1.72,1.95,2.21,2.52,2.88,3.3,3.77,4.3,4.94,5.51],[30.0,1.8,2.04,2.32,2.65,3.03,3.48,3.99,4.56,5.27,5.89],[32.0,1.87,2.13,2.43,2.77,3.18,3.66,4.2,4.82,5.6,6.24],[34.0,1.94,2.21,2.53,2.9,3.33,3.84,4.42,5.08,5.92,6.65],[36.0,2.02,2.3,2.63,3.02,3.48,4.02,4.63,5.33,6.23,7.02],[38.0,2.09,2.38,2.73,3.14,3.62,4.2,4.84,5.58,6.6,7.43],[40.0,2.16,2.47,2.83,3.26,3.77,4.38,5.05,5.83,6.91,7.84],[45.0,2.33,2.67,3.08,3.53,4.12,4.78,5.55,6.45,7.72,8.8],[50.0,2.5,2.88,3.32,3.8,4.47,5.18,6.05,7.07,8.52,9.9],[55.0,2.66,3.07,3.56,4.07,4.82,5.58,6.55,7.69,9.4,10.8],[60.0,2.83,3.27,3.79,4.34,5.16,5.98,7.05,8.31,10.2,11.8],[65.0,2.99,3.46,4.02,4.61,5.5,6.38,7.55,8.93,11.0,12.7],[70.0,3.14,3.65,4.25,4.88,5.83,6.78,8.05,9.55,11.7,13.7],[75.0,3.3,3.84,4.48,5.15,6.16,7.18,8.55,10.17,12.5,14.7],[80.0,3.45,4.02,4.7,5.42,6.49,7.58,9.06,10.79,13.4,15.7],[85.0,3.6,4.2,4.92,5.69,6.82,7.98,9.57,11.41,14.2,16.8],[90.0,3.75,4.38,5.14,5.96,7.15,8.38,10.08,12.04,14.9,17.7],[95.0,3.9,4.56,5.36,6.23,7.48,8.78,10.59,12.67,15.6,18.6],[100.0,4.05,4.74,5.58,6.5,7.81,9.18,11.1,13.3,16.5,19.6],[105.0,4.2,4.92,5.8,6.77,8.14,9.58,11.61,13.93,17.2,20.6],[110.0,4.35,5.1,6.02,7.04,8.47,9.99,12.12,14.56,18.0,21.6],[115.0,4.5,5.28,6.24,7.31,8.8,10.4,12.63,15.19,18.8,22.6],[120.0,4.65,5.46,6.46,7.58,9.13,10.81,13.14,15.87,19.5,23.6],[125.0,4.8,5.64,6.68,7.85,9.46,11.22,13.65,16.45,20.2,24.6],[130.0,4.95,5.82,6.9,8.12,9.79,11.63,14.16,17.08,21.0,25.5],[135.0,5.1,6.0,7.12,8.39,10.12,12.04,14.67,17.71,21.9,26.5],[140.0,5.25,6.18,7.34,8.66,10.45,12.45,15.18,18.34,22.7,27.5],[145.0,5.39,6.36,7.56,8.93,10.77,12.86,15.69,18.97,23.4,28.4],[150.0,5.53,6.54,7.78,9.2,11.09,13.27,16.2,19.6,24.2,29.4],[155.0,5.67,6.72,8.0,9.47,11.41,13.68,16.71,20.23,25.0,30.4],[160.0,5.81,6.9,8.22,9.74,11.73,14.09,17.22,20.86,25.6,31.3],[165.0,5.95,7.07,8.44,10.01,12.05,14.5,17.73,21.49,26.4,32.5],[170.0,6.09,7.23,8.66,10.28,12.37,14.91,18.24,22.12,27.1,33.6],[175.0,6.23,7.39,8.88,10.55,12.69,15.32,18.75,22.75,27.9,34.7],[180.0,6.37,7.55,9.1,10.82,13.01,15.73,19.26,23.38,28.5,35.4],[185.0,6.5,7.71,9.32,11.09,13.33,16.14,19.77,24.01,29.4,36.6],[190.0,6.63,7.87,9.54,11.36,13.65,16.55,20.28,24.64,30.1,37.6],[195.0,6.76,8.03,9.75,11.63,13.97,16.96,20.79,25.27,30.9,38.3],[200.0,6.89,8.19,9.96,11.9,14.3,17.4,21.3,25.9,31.8,39.5]];
const ps=[.1,.125,.16,.2,.25,.316,.4,.5,.63,.8];
function alpha31(N,P,method){
 if(method!=='linear'||!(N>0&&P>0&&P<=1)||P>.1&&N<=200)return lookupAlpha(N,P);
 const v=N*P;if(v<.015)return .2;
 const i=b2.findIndex(t=>t[0]>=v-1e-10);if(i<0)return null;
 if(!i||Math.abs(b2[i][0]-v)<1e-10)return b2[i][1];
 const [a,b]=b2[i-1],[c,d]=b2[i];
 return b+(v-a)*(d-b)/(c-a)
}
function alphaLabel(x){return x.alphaMethod==='linear'?'Б.2 с линейной интерполяцией, Б.1 по верхним узлам':'Б.1/Б.2, ближайшая верхняя строка/столбец (консервативный выбор)'}
function lookupAlpha(N,P){if(!(N>0&&P>0&&P<=1))return null;if(P>.1&&N<=200){const row=b1.find(x=>x[0]>=N),i=ps.findIndex(x=>x>=P-1e-10);return row&&i>=0?row[i+1]:null;}return alphaB2(N,P);}
const hourRates={none:50,solid:300,gas:300,shower:100,short:300,long:300};
function hourly(x){if(x.hourMode==='estimate')return {value:hourEstimate(x.people,x.waterProfile).hour,q:null,a:null,P:null,N:null,estimate:true};let q=pos(x.hourQ0),a=pos(x.hourAlpha),P=null,N=null;
if(x.hourMode==='auto'){const rate=q0Rates[x.waterProfile],U=int(x.people);N=int(x.fixtures);q=hourRates[x.waterProfile]??null;if(!rate||!(N>0&&U>0&&q)||x.peakHomogeneous!=='yes')return {value:null,q,a:null,P:null,N};P=rate[1]*U/(q*N);a=alpha31(N,P,x.alphaMethod);}
return {value:(x.hourMode==='auto'||txt(x.hourRef))&&q>0&&a>0 ? .005*q*a:null,q,a,P,N};}

const hotHrRates={shower:[4.5,60],short:[5.7,200],long:[6.5,200]};
const sewerTable=[[4.0,0.61,0.51,0.46,0.43,0.4,0.36,0.34,0.31,0.27,0.25,0.23,0.15,0.13],[8.0,0.63,0.53,0.48,0.45,0.41,0.37,0.35,0.32,0.28,0.26,0.24,0.16,0.13],[12.0,0.64,0.54,0.49,0.46,0.42,0.39,0.36,0.33,0.29,0.26,0.24,0.16,0.14],[16.0,0.65,0.55,0.5,0.47,0.43,0.39,0.37,0.33,0.3,0.27,0.25,0.17,0.14],[20.0,0.66,0.56,0.51,0.48,0.44,0.4,0.38,0.34,0.3,0.28,0.25,0.17,0.14],[24.0,0.67,0.57,0.52,0.48,0.45,0.41,0.38,0.35,0.31,0.28,0.26,0.17,0.15],[28.0,0.68,0.58,0.53,0.49,0.46,0.42,0.39,0.36,0.31,0.29,0.27,0.18,0.15],[32.0,0.68,0.59,0.53,0.5,0.47,0.43,0.4,0.36,0.32,0.3,0.27,0.18,0.15],[36.0,0.69,0.59,0.54,0.51,0.47,0.43,0.4,0.37,0.33,0.3,0.28,0.19,0.16],[40.0,0.7,0.6,0.55,0.52,0.48,0.44,0.41,0.37,0.33,0.31,0.28,0.19,0.16],[100.0,0.77,0.69,0.64,0.6,0.56,0.52,0.49,0.45,0.4,0.37,0.34,0.23,0.2],[500.0,0.95,0.92,0.89,0.88,0.86,0.83,0.81,0.77,0.73,0.7,0.66,0.5,0.44],[1000.0,0.99,0.98,0.97,0.97,0.96,0.95,0.94,0.93,0.91,0.9,0.88,0.77,0.71]];
function sewerK(N,L){const lens=[1,3,5,7,10,15,20,30,40,50,100,500,1000];if(!(N>=4&&N<=1000&&L>=1&&L<=1000))return null;const row=sewerTable.find(a=>a[0]>=N),i=lens.reduce((j,v,i)=>v<=L?i:j,-1);return row&&i>=0?row[i+1]:null;}
function hotHourly(x){if(x.hotHourMode==='estimate')return {value:hourEstimate(x.people,x.waterProfile).hotHour,q:null,a:null,P:null,N:null,estimate:true};let q=pos(x.hotHourQ0),a=pos(x.hotHourAlpha),P=null,N=null;
if(x.hotHourMode==='auto'){const rate=hotHrRates[x.waterProfile],U=int(x.people);N=int(x.hotFixtures);if(!rate||!(N>0&&U>0)||x.peakHomogeneous!=='yes')return {value:null,q:null,a:null,P:null,N};q=rate[1];P=rate[0]*U/(q*N);a=alpha31(N,P,x.alphaMethod);}
return {value:(x.hotHourMode==='auto'||txt(x.hotHourRef))&&q>0&&a>0 ? .005*q*a:null,q,a,P,N};}
function dhwHeat(x,hot,hh){if(x.hotHeatMode!=='auto')return {average:null,peak:txt(x.hotHeatRef)?n(x.hotPower):null};const th=n(x.hotTemp),tc=n(x.coldTemp),loss=n(x.hotLoss);if(th===null||tc===null||th<=tc||loss===null||!txt(x.hotHeatRef))return {average:null,peak:null};const factor=1.16*(th-tc);return {average:known(hot)?hot/24*factor+loss:null,peak:known(hh.value)?hh.value*factor+loss:null};}
const climatic=(typeof module==='object'?require('./profiles60.js'):root.Profiles60).stations;
function temperature(x,city){if(x.climateMode==='auto')return climatic[city]?.t??null;if(x.climateMode==='manual'&&txt(x.climateRef)&&String(x.tOutside??'').trim()!==''){const t=Number(String(x.tOutside).replace(',','.'));return Number.isFinite(t)&&t>=-80&&t<=20?t:null;}return null;}
function thermalParts(x,city){const t=temperature(x,city),ti=n(x.tInside),dt=t===null||ti===null||ti<t?null:ti-t;let trans=n(x.transmission),vent=n(x.vent);
if(x.transMode==='auto'){const keys=['Wall','Window','Roof','Floor','Door'];const a=keys.map(k=>{const area=n(x['area'+k]),R=pos(x['r'+k]);return area===0?0:area!==null&&R?area/R:null});const h=n(x.hOther);trans=x.thermalOk==='yes'&&dt!==null&&h!==null&&sum(a)!==null?(sum(a)+h)*dt/1000:null;}
if(x.ventMode==='auto'){const flow=n(x.airFlow),rho=pos(x.airDensity);vent=x.thermalOk==='yes'&&dt!==null&&flow!==null&&rho>0?0.28*flow*rho*dt/1000:null;}
return {t,dt,trans,vent};}
const gasRows=[[1,1,1,.7,.75],[2,.65,.84,.56,.64],[3,.45,.73,.48,.52],[4,.35,.59,.43,.39],[5,.29,.48,.4,.375],[6,.28,.41,.392,.36],[7,.28,.36,.37,.345],[8,.265,.32,.36,.335],[9,.258,.289,.345,.32],[10,.254,.263,.34,.315],[15,.24,.242,.3,.275],[20,.235,.23,.28,.26],[30,.231,.218,.25,.235],[40,.227,.213,.23,.205],[50,.223,.21,.215,.193],[60,.22,.207,.203,.186],[70,.217,.205,.195,.18],[80,.214,.204,.192,.175],[90,.212,.203,.187,.171],[100,.21,.202,.185,.163],[400,.18,.17,.15,.135]];
// СП 402.1325800.2018 (изм.1, с 20.01.2023), п.4.16, прил. А.
// The appliance relationship is explicit before applying A.4. No automatic
// migration of a previously ambiguous combined DHW/boiler configuration.
const gas402ref='СП 402.1325800.2018 изм. 1, п.4.16, пп.А.2–А.3, табл. А.1; п.А.4 для двухконтурных котлов';
const gasBasis=v=>txt(v)&&! /^(?:[-–—?.\s]+|нет(?: данных| документа| сведений)?|без данных|неизвестно|не (?:указано|проверено|подтверждено|задано|установлено|определено|известно|выдано)|уточнить|unknown|n\/a|н[./-]?д\.?)$/i.test(v.trim());
function gasDemand(x){
 if(x.gasMode!=='auto'){const manual=x.gasMode===undefined||x.gasMode===null||x.gasMode===''||x.gasMode==='manual';return {value:manual&&gasBasis(x.gasRef)?n(x.gas):null,k:null,method:manual?'Внешний расчёт':'Неизвестный режим расчёта газа',ref:refs.gas,estimated:false};}
 const count=int(x.gasCount),q=pos(x.gasRate),j=['4','2','4h','2h'].indexOf(x.gasType),boilers=int(x.boilerCount),br=pos(x.boilerRate),relation=x.gasRelation||'', paired=j>=2;
 let k=null,stove=null,kBoiler=null,boiler=null,matched=null,adjacent=null;
 const incomplete=method=>({value:null,k,kBoiler,method,ref:gas402ref,estimated:false});
 if(x.gasOk!=='yes'||!gasBasis(x.gasRef))return incomplete('Подтвердите область СП 402 и паспортные расходы оборудования; внутренние сети жилых зданий, природный газ ≤0,005 МПа.');
 if(!['','distinct','separate','two-circuit'].includes(relation))return incomplete('Неизвестный тип связи газовых приборов.');
 if(count===null||boilers===null)return incomplete('Укажите число квартир / групп и котлов; отсутствие — явный 0.');
 if(count>400)return incomplete('Таблица А.1 ограничена 400 квартирами; нужен внешний расчёт.');
 if(count===0)stove=0;
 else if(j>=0&&q){
   const row=gasRows.slice().reverse().find(a=>a[0]<=count);
   if(row){matched=row[0];k=row[j+1];stove=count*q*k;if(matched!==count)adjacent=gasRows.find(a=>a[0]>count);}
 }
 if(stove===null)return incomplete('Укажите тип и паспортный расход одной квартиры / группы приборов.');
 // 4h and 2h group already contains a DHW appliance. If another boiler
 // is entered, its identity must be resolved, even when gasOk was previously set.
 const overlap=count>0&&paired&&boilers>0;
 if(overlap){
  if(!['separate','two-circuit'].includes(relation)||!gasBasis(x.gasRelationRef))
   return incomplete('Повторно проверьте состав: ГВС и котлы указаны одновременно. Выберите отдельные отопительные приборы либо те же двухконтурные котлы и укажите основание.');
 }else if(['separate','two-circuit'].includes(relation)){
  return incomplete('Выбранный режим требует группы плита + ГВС и положительного числа котлов.');
 }
 if(boilers===0)boiler=0;
 else if(br){
   if(relation==='two-circuit'){
     if(!overlap||boilers!==count||k===null)return incomplete('Для п.А.4 число одинаковых двухконтурных котлов должно совпадать с числом квартир в группе; смешанный состав требует отдельного расчёта.');
     kBoiler=0.85-k;
   }else kBoiler=0.85;
   boiler=boilers*br*kBoiler;
 }
 if(boiler===null)return incomplete('Укажите паспортный часовой расход котла в режиме отопления.');
 // Outside listed integer nodes, СП 402 gives no interpolation rule. A
 // dual-circuit sum is affine in K, but Kот=0.85−K reverses the direction.
 // Do not assume the lower count always gives the larger total.
 const lower=matched, upper=adjacent?.[0]??null;
 if(upper!==null){
  const k2=adjacent[j+1], boilerK2=relation==='two-circuit'?0.85-k2:kBoiler;
  const s2=count*q*k2, b2=boilers===0?0:boilers*br*boilerK2;
  if(s2+b2>stove+boiler){matched=upper;k=k2;stove=s2;kBoiler=boilerK2;boiler=b2;}
 }
 const total=sum([stove,boiler]);
 if(!Number.isFinite(total)||total>Number.MAX_SAFE_INTEGER)return incomplete('Расход вне допустимого числового диапазона.');
 const estimated=upper!==null;
 const method=(count===0?'Группа плит/ГВС: 0':count+' × '+q+' × '+k)+(boilers===0?' + котлы: 0':' + '+boilers+' × '+br+' × '+(relation==='two-circuit'?'(0,85 − '+k+')':'0,85'))+' = '+total+' м³/ч'+(relation==='two-circuit'?' · СП 402 п.А.4: тот же двухконтурный котёл, отдельно ГВС и отопление':overlap?' · отдельные отопительные приборы, без двойного учёта':'')+(estimated?' · предварительная оценка по соседним строкам табл. А.1 ('+lower+' и '+upper+' кв.); выбрана большая сумма (строка '+matched+' кв.); не нормативная интерполяция, уточнить внешний расчёт':'')+(overlap?' · основание состава: '+x.gasRelationRef.trim():'')+' · паспорта: '+x.gasRef.trim();
 return {value:total,k,kBoiler,method,ref:gas402ref,estimated};
}
const mixedK={electric:{canteen:.6,restaurant:.7,shop1:.6,shop2:.8,office:.6,kindergarten:.35,hotel:.7,gas:.9},gas:{canteen:.6,restaurant:.7,shop1:.5,shop2:.8,office:.4,kindergarten:.4,hotel:.7,electric:.9}};
// Table 7.13: for commerce dominant, use row for the respective category.
const reverseK={canteen:[.4,.4],restaurant:[.4,.4],shop1:[.5,.4],shop2:[.5,.4],office:[.5,.4],hotel:[.8,.8],kindergarten:[.35,null]};
function mixed(x,kw){if(x.mixMode!=='auto'||x.mixOk!=='yes'||!txt(x.mixRef)||!known(kw))return {value:null,k:null};const com=n(x.comPower),type=x.comType,st=x.stove==='electric'?'electric':x.stove==='gas'||x.stove==='lpg'?'gas':null,park=n(x.openParkPower);if(com===null||park===null||!st)return {value:null,k:null};if(com===0)return {value:kw+park,k:1};const k1=mixedK[st]?.[type],k2=reverseK[type]?.[st==='electric'?0:1];if(k1==null||k2==null)return {value:null,k:null};const a=kw+k1*com,b=com+k2*kw;const result=Math.max(a,b);return {value:result+park,k:'максимум двух вариантов (консервативно): '+k1+' / '+k2};}
function transformer(x,kw){const pf=pos(x.tpPf),rating=pos(x.tpRating),count=int(x.tpCount),reserve=n(x.tpReserve);if(!known(kw)||!pf||pf>1||!rating||!count||reserve===null||reserve>100||x.tpOk!=='yes')return {s:null,margin:null,n1:null};const s=kw/pf*(1+reserve/100);return {s,margin:rating*count-s,n1:rating*(count-1)-s};}
function compareCase(){const stated=(280+.6*80+.9*(9.6+21+20)),corrected=(280+.6*400*.25+.9*(9.6+21+20));return {stated,corrected,delta:corrected-stated,commerce:400*.25,commerceDelta:400*.25-80};}

function calc(x={},region='',city=''){
if(typeof x.peakRef==='string'&&x.peakRef.includes('для отсутствующих N принято U'))x={...x,peakHomogeneous:'',hourMode:x.hourMode==='auto'?'estimate':x.hourMode,hotHourMode:x.hotHourMode==='auto'?'estimate':x.hotHourMode};
const r=[];const add=(id,label,unit,value,ref,formula,kind='Расчёт по СП',limit=null)=>{value=known(value)?value:null;limit=n(limit);r.push({id,label,unit,value,limit,delta:known(value)&&known(limit)?limit-value:null,ref,formula,kind,status:value===null?'Нет данных / условия не подтверждены':kind});};
const a=G.apartment(x),k=int(x.apartments)<6&&int(x.apartments)>0?1:regionFactor(region);
const p=n(x.housePower),kw=x.eOk==='yes'&&txt(x.eRef)&&known(a.kw)&&known(k)&&known(p)?k*a.kw+.9*p:null;
add('elec','ЭОМ — жилое присоединение','кВт',kw,refs.e,'P = k × Pкв + 0,9 × Pс; k = '+(k??'не установлен')+'; Pкв = '+(a.kw??'—')+'; без коммерции; резервные и пожарные нагрузки отдельно','Расчёт по СП',x.tuElec);
const mx=mixed(x,kw);add('mixed','ЭОМ — жилой и один общественный ввод','кВт',mx.value,'СП 256, п.7.2.19, формулы (13), (14), табл. 7.13','Pmax + K×Pпроч + Pоткр.стоянки; K='+ (mx.k??'—') +' ; общий ввод, один общественный тип','Расчёт по СП',x.tuMixed);const tp=transformer(x,x.mixMode==='auto'?mx.value:kw);add('tp','ТП — требуемая полная мощность с резервом','кВА',tp.s,refs.e,'P/cosφ × (1+резерв/100); ориентир, не подбор сети','Предварительный инженерный расчёт',tp.margin===null?null:tp.s+tp.margin);add('tpN1','ТП — проверка N−1 без перегрузки','кВА',tp.s,refs.e,'Доступная мощность Sном × (n−1); сравнение с полной нагрузкой','Предварительный N−1',tp.n1===null?null:tp.s+tp.n1);
const pf=pos(x.pf);add('kva','Полная мощность жилого присоединения','кВА',known(kw)&&pf&&pf<=1?kw/pf:null,refs.e,'S = P / cos φ; cos φ вводится из расчёта','Расчёт по исходным данным');
const w=G.waterProfiles[x.waterProfile],u=int(x.people),water=w&&u!==null?u*w.total/1000:null,hot=w&&u!==null?u*(w.hot??0)/1000:null;
add('water','Жильё: хозяйственная вода всего','м³/сут',water,refs.w,'U × qсут / 1000; qсут = '+(w?.total??'—')+' л/чел·сут');
add('hot','Жильё: централизованная ГВС','м³/сут',hot,refs.w,'U × qсут.г / 1000; qсут.г = '+(w?w.hot??'0 (нет ЦГВС)':'—'));
add('cold','Жильё: ХВС (без объёма ЦГВС)','м³/сут',known(water)&&known(hot)?water-hot:null,refs.w,'Qобщ − Qг');
const waterAll=sum([water,n(x.additionalWater)]);add('waterAll','Водопотребление здания, всего','м³/сут',waterAll,refs.w,'Qжил + Qпроч; полив и другие расходы по отдельному расчёту','Свод по исходным данным',x.tuWater);
const wp=waterPeak(x),peak=wp.value;
const hr=hourly(x);add('hour','ВК — максимальный часовой расход','м³/ч',hr.value,hr.estimate?'СП 30, п.5.11, табл.5.2':'СП 30, пп. 5.8–5.10, формулы (9), (10), прил. Б',hr.estimate?hourEstimateRef:(x.hourMode==='auto'?alphaLabel(x)+' · ':'')+'0,005 × q0,hr × αhr; Phr = '+(hr.P??'—')+'; αhr = '+(hr.a??'—')+'; q0,hr = '+(hr.q??'—'),hr.estimate?'Оценка по СП, не расчёт ввода':'Расчёт по СП',x.tuHour);
add('peak','Максимальный секундный расход (общий)','л/с',peak,refs.peak,'max(5 × q0 × α, qmax прибора); q0='+ (wp.q0??'—') +'; α='+ (wp.alpha??'—') +'; N='+ (wp.N??'—') +'; P='+ (wp.P===null?'—':wp.P.toFixed(5)) +'; NP='+ (wp.np===null?'—':wp.np.toFixed(4)) +'; '+wp.mode,'Расчёт по СП',x.tuPeak);
if(x.waterProfile==='long'&&x.peakHomogeneous==='yes'){
 const spec='СП 30, пп. 5.2–5.4, 5.8–5.10, А.2 и Б';
 for(const [key,label,N] of [['hot','ГВС',x.hotFixtures],['cold','ХВС',x.coldFixtures]]){
 const z=water31(x.people,N,key,x.alphaMethod);
 add(key+'Second31',label+' · секундный расход группы','л/с',z.second,spec,'5 × q0 × α, '+alphaLabel(x)+' · концевые участки проверить отдельно');
 if(key==='cold')add('coldHour31','ХВС · максимум часа','м³/ч',z.hour,spec,'0,005 × 200 × αч, '+alphaLabel(x))
 }}
const sf=pos(x.sewerFixture);add('sewerStack','К1 — секундный расход стояка','л/с',x.sewerStackOk==='yes'&&known(peak)&&sf?peak+sf:null,'СП 30, п. 5.5, формула (5), табл. А.1','qобщ + qmax стока прибора; только условия п.5.5','Расчёт по СП');
const sl=pos(x.sewerLength),sn=int(x.sewerN),sk=sewerK(sn,sl);add('sewerHorizontal','К1 — горизонтальный участок','л/с',x.sewerHorizontalOk==='yes'&&!hr.estimate&&known(hr.value)&&sf&&known(sk)?hr.value/3.6+sk*sf:null,'СП 30, п.5.7, формула (7), табл.5.1','qhr/3,6 + Ks×q0s; Ks='+ (sk??'—') +' ; ближайшие большие N и меньшая L (консервативно)','Расчёт по СП');const irrigation=n(x.irrigation);const sew=x.sewerMode==='auto'?(x.sewerDailyOk==='yes'&&known(waterAll)&&irrigation!==null&&irrigation<=waterAll?waterAll-irrigation:null):txt(x.sewerRef)?sum([n(x.resSewer),n(x.otherSewer)]):null;add('sewer','Хозяйственно-бытовые стоки','м³/сут',sew,refs.sewer,x.sewerMode==='auto'?'СП 30 п.5.13: Qсут.воды − Qполив; только подтверждённый баланс':'Qжил.ст + Qпроч.ст; без полива, расход по отдельному расчёту','Свод по исходным данным',x.tuSewer);
const rn=pos(x.rainN),z=pos(x.rainZ),F=pos(x.rainF),tr=pos(x.rainT),q20=pos(x.rainQ20),m=pos(x.rainM),period=pos(x.rainP),gamma=pos(x.rainGamma);let A=pos(x.rainA);if(x.rainMode==='formula'){const b=m>1&&period?1+Math.log(period)/Math.log(m):null;A=q20&&rn&&gamma&&b>0?q20*20**rn*b**gamma:null;}const shortRain=tr>=10?1:tr===5?.8:tr===7?.9:null;const storm=txt(x.rainRef)&&A&&rn&&z&&F&&F<=150&&shortRain!=null?shortRain*z*A**1.2*F/tr**(1.2*rn-.1):null;
add('storm','Дождевой сток (расчётный участок)','л/с',storm,refs.rain,'Q = k(t) × zср × A^1,2 × F / t^(1,2n − 0,1); F ≤ 150 га; при t=5 мин k=0,8, t=7 k=0,9, t≥10 k=1; для иных t<10 нужен внешний расчёт; A='+ (A??'—') +'; '+(x.rainMode==='formula'?'Ж.2: A=q20×20^n×(1+lg(P)/lg(m))^γ':'A из метеоданных / расчёта'),'Расчёт по СП',x.tuStorm);
const th=thermalParts(x,city);add('transmission','ОВ — трансмиссионные потери','кВт',th.trans,refs.heat,'Σ(A/R) × Δt / 1000; Δt='+ (th.dt??'—') +'; tнар='+ (th.t??'—') +'; отдельная строка иных потерь H, Вт/К','Расчёт / введённые данные');add('ventilation','ОВ — нагрев приточного воздуха','кВт',th.vent,refs.heat,'0,28 × L × ρ × Δt / 1000; СП 60, А.5','Расчёт / введённые данные');
const thermal=txt(x.heatRef)?sum([th.trans,th.vent,n(x.infiltration),n(x.materials)]):null;
add('heat','Отопление и вентиляция','кВт',thermal,refs.heat,'Σ(Qтр + Qв + Qинф + Qмат); составляющие по А.2–А.6','Свод по СП');
const hh=hotHourly(x),hw=dhwHeat(x,hot,hh);add('hotHour','ГВС — максимальный часовой расход','м³/ч',hh.value,hh.estimate?'СП 30, п.5.11, табл.5.2':'СП 30, пп.5.8–5.10, табл. А.2, прил. Б',hh.estimate?hourEstimateRef:(x.hotHourMode==='auto'?alphaLabel(x)+' · ':'')+'0,005 × q0,hr,г × αhr; Phr='+ (hh.P??'—') +'; α='+ (hh.a??'—'),hh.estimate?'Оценка по СП, не расчёт ввода':'Расчёт по СП');add('hotHeatAvg','ГВС — тепло средний час','кВт',hw.average,'СП 30, п.5.12 формула (12)','1,16 × qг,ср × (tг−tх) + Qпотерь','Расчёт по СП');add('hotHeatPeak','ГВС — тепло максимальный час','кВт',hw.peak,'СП 30, п.5.12 формула (13)','1,16 × qг,max × (tг−tх) + Qпотерь; или внешний расчёт',hh.estimate&&x.hotHeatMode==='auto'?'Оценка по СП, не расчёт ввода':'Расчёт / введённые данные');const heatAll=sum([thermal,hw.peak,n(x.otherHeat)]);add('heatAll','Тепловая нагрузка всего','кВт',heatAll,refs.heat+'; СП 124.13330.2012','Qот+вент + QГВС + Qпроч; ГВС по отдельному расчёту',hh.estimate&&x.hotHeatMode==='auto'?'Свод с оценочным пиком ГВС':'Свод по исходным данным',x.tuHeat);
const f=x.fireOk==='yes'?fire(x.fireFloors,x.fireVolume):null;
add('fire','Наружное ПТ — один пожар','л/с',f,refs.fire,'Таблица 2, Ф1.3, этажи все уровни, строительный объём; без льготы малых поселений','Расчёт по СП',x.tuFire);
const dur=x.fireClass==='c0'?2:x.fireClass==='other'?3:null;
add('fireVolume','Объём наружного ПТ без пополнения','м³',known(f)&&dur?3.6*f*dur:null,refs.fire,'V = 3,6 × q × t; не объём резервуара ЖК');
const streams=int(x.streams),rate=pos(x.streamRate);
add('vpv','ВПВ · по данным проекта','л/с',txt(x.vpvRef)&&streams!==null&&(streams===0||rate)?streams===0?0:streams*rate:null,refs.vpv,'Число ПК × принятый расход. Подтвердите минимум и гидравлику','Расчёт по исходным данным',x.tuVpv);
const gd=gasDemand(x);add('gas','Газ — расчётный часовой расход','м³/ч',gd.value,gd.ref,gd.method,x.gasMode==='auto'?(gd.estimated?'Оценка по СП, не расчёт ввода':'Расчёт по СП (применимость подтверждает инженер)'):'Внешний расчёт',gd.estimated?null:x.tuGas);
const ag={'1':[.08,10,60,30],'2':[.12,30,120,60],'3':[.24,60,120,60],'4.1':[.30,110,180,60]}[x.aupGroup];let intensity=pos(x.aupIntensity),area=pos(x.aupArea),duration=pos(x.aupTime),minAup=null;if(x.aupOk==='yes'){if(x.aupMode==='table'&&ag){intensity=ag[0];area=ag[2];duration=ag[3];minAup=Math.max(ag[1],intensity*area);}else if(x.aupMode!=='table'&&intensity&&area){minAup=intensity*area;}}add('aupMin','АУПТ — нижняя оценка расхода по интенсивности','л/с',minAup,refs.aup,x.aupMode==='table'?'max(Qмин табл.6.1, i × F); полный стандартный расчётный участок; i='+intensity+'; F='+area+'; не гидравлический расчёт':'i × F; только оценка интенсивности, не минимум табл.6.1 и не гидравлика','Контрольная нижняя оценка');add('aupVol','АУПТ — нижняя оценка запаса воды','м³',known(minAup)&&duration?minAup*duration*60/1000:null,refs.aup,'Qmin × t × 60 / 1000; без иных потребителей и пополнения','Контрольная нижняя оценка');const doorArea=pos(x.smokeDoorArea),velocity=x.smokeScenario==='vestibule'?1.3:x.smokeScenario==='safezone'?1.5:pos(x.smokeVelocity);add('pdOpening','ПД — расход через открытый проём','м³/ч',x.smokeOk==='yes'&&doorArea&&velocity?3600*doorArea*velocity:null,refs.smoke,'3600 × A × v; v='+ (velocity??'—') +' м/с; СП 7 п.7.15, только проём; утечки, давление и сценарии отдельно','Контрольная оценка');
for(const [id,label,unit,field,ref,source] of [['aup','АУПТ — гидравлический расчёт','л/с','aup',refs.aup,'aupRef'],['smoke','ДУ — расчёт дымоудаления','м³/ч','smoke',refs.smoke,'smokeRef'],['pressure','ПД — расчёт подпора','м³/ч','pressure',refs.smoke,'smokeRef']])add(id,label,unit,txt(x[source])?n(x[field]):null,ref,'Переданное значение из профильного расчёта; отсутствие = только явный 0','Внешний расчёт',x['tu'+id[0].toUpperCase()+id.slice(1)]);
const pairs={elec:'projectElec',mixed:'projectMixed',waterAll:'projectWater',hour:'projectHour',sewer:'projectSewer',heatAll:'projectHeat',gas:'projectGas'};for(const row of r){row.project=n(x[pairs[row.id]]);row.projectDelta=known(row.value)&&known(row.project)&&!(row.id==='gas'&&gd.estimated)?row.project-row.value:null;}return r;
}
const aggregateIds=['elec','kva','water','hot','cold','waterAll','sewer','heat','heatAll'];
function aggregate(entries,region,limits={},city=''){if(!entries.length)return [];const result=entries.map(e=>calc(e,region,city));return result[0].filter(r=>aggregateIds.includes(r.id)).map(r=>{const value=sum(result.map(x=>x.find(y=>y.id===r.id).value)),limit=n(limits[r.id]);const project=sum(result.map(x=>x.find(y=>y.id===r.id).project));return {...r,value,project,projectDelta:known(value)&&known(project)?project-value:null,limit,delta:known(value)&&known(limit)?limit-value:null,formula:'Арифметическая сумма по зданиям (без учёта несовпадения пиков); '+r.formula,kind:'Свод; не расчёт общей сети',status:value===null?'Не все здания рассчитаны':'Свод; не расчёт общей сети'};});}
function commonTP(entries,cfg,region){if(!entries.length||cfg.commonOk!=='yes'||!txt(cfg.commonRef))return [];const ns=entries.map(e=>int(e.apartments)),areas=entries.map(e=>n(e.avgArea)),st=entries[0].stove;if(ns.some(v=>!v)||areas.some(v=>!v)||!st||entries.some(e=>e.stove!==st||e.typical!=='yes'))return [];const count=sum(ns),avg=areas.reduce((a,v,i)=>a+v*ns[i],0)/count;const x={apartments:count,avgArea:avg,typical:'yes',stove:st,apartmentPower:cfg.commonApartmentPower,housePower:cfg.commonHousePower,eOk:'yes',eRef:cfg.commonRef,tuElec:cfg.commonTuElec,mixMode:cfg.commonMixMode,mixOk:'yes',comPower:cfg.commonComPower,comType:cfg.commonComType,openParkPower:cfg.commonPark,mixRef:cfg.commonRef,tuMixed:cfg.commonTuMixed,tpOk:'yes',tpPf:cfg.commonPf,tpReserve:cfg.commonReserve,tpCount:cfg.commonCount,tpRating:cfg.commonRating,projectElec:cfg.commonProject,projectMixed:cfg.commonMixedProject};return calc(x,region).filter(r=>['elec','mixed','tp','tpN1'].includes(r.id)).map(r=>({...r,label:'Общая ТП · '+r.label,formula:'Общий ввод '+count+' квартир; '+r.formula}));}
// Fast mode uses the existing verified calculation engines; assumptions never become confirmed inputs.
const M=typeof module==='object'?require('./model.js'):root.Model;
// СП 30.13330.2020, п.5.11, табл.5.2, supplied edition (changes 1–5), p.15.
const hourly52=[[150,3.75,4.88],[200,3.43,4.88],[300,3.05,4.63],[500,2.68,4.05],[750,2.45,3.63],[1000,2.31,3.45],[1500,2.13,3.30],[2500,2,2.96],[4000,1.9,2.8],[6000,1.83,2.7],[7500,1.8,2.65],[10000,1.77,2.6],[20000,1.71,2.48],[50000,1.65,2.4]];
function hourEstimate(U,profile){
 U=int(U);const p=G.waterProfiles[profile],row=U>=150&&U<=50000?hourly52.slice().reverse().find(a=>a[0]<=U):null;
 if(!p||!row)return {hour:null,hotHour:null,hotHeat:null,row:null,k:null,kh:null};
 const hour=U*p.total/24000*row[1],hotHour=U*(p.hot??0)/24000*row[2];
 return {hour,hotHour,hotHeat:hotHour*1.16*60,row:row[0],k:row[1],kh:row[2]};
}
const hourEstimateRef='СП 30, п.5.11, табл.5.2: Qсут/24 × Kч. 150–50 000 жителей; между узлами выбран больший Kч (по меньшей численности), предположение метода. Только жилая часть, не расчёт общего ввода.';
const quickDefaults={stove:'electric',waterProfile:'long',population:'estimate',analog:'no',heatRate:'65',commerceRate:'0.25'};
function quick(houses,opt={},cfg={},region='',city=''){
 const conf={...quickDefaults,...cfg},factor=regionFactor(region),profile=G.waterProfiles[conf.waterProfile];
 const houseData=houses.map(h=>{
  const v=M.normalize(h);
  const estimate=v.population===null&&String(h.population??'').trim()===''&&conf.population==='estimate'?M.calc(v,{...opt,popMode:'estimate'}).pop:null;
  const U=v.population>0?v.population:estimate>0?estimate:null;
  const k=v.apartments>0&&v.apartments<6?1:factor;
  const avg=v.apartments>0&&v.area>0?v.area/v.apartments:null;
  const ap=G.apartment({apartments:v.apartments,avgArea:avg,typical:'yes',stove:conf.stove});
  const x={people:U,waterProfile:conf.waterProfile};
  const rows=calc(x,region,city),val=id=>rows.find(r=>r.id===id)?.value??null;
  const est=hourEstimate(U,conf.waterProfile);const hotHour=est.hotHour;
  return {name:v.name,source:v.population>0?'ТЭП: проектное':U?'Оценка по градостроительным ТЭП':'Нет данных',values:{apartments: v.apartments,area:v.area,avg,people:U,elec:!(h.method==='mix'&&(h.mix||[]).some(r=>M.n(r.count)>0&&(M.n(r.avg)<35||M.n(r.avg)>90)))&&known(ap.base)&&known(k)?ap.base*k:null,water:val('water'),hot:val('hot'),cold:val('cold'),sewer:val('water'),hour:est.hour,peak:null,hotHour,hotHeat:est.hotHeat,heat:conf.analog==='yes'&&v.area>0&&pos(conf.heatRate)?v.area*pos(conf.heatRate)/1000:null,commerce:conf.analog==='yes'&&n(v.commercial)!==null&&pos(conf.commerceRate)?v.commercial*pos(conf.commerceRate):null}};
 });
 const defs=[
 ['apartments','Квартиры','шт.','ТЭП, включая квартирографию','sum'],
 ['area','Площадь квартир','м²','ТЭП','sum'],
 ['avg','Средняя квартира','м²','Площадь квартир / количество','avg'],
 ['people','Жители','чел.','Проектное население или условная оценка градостроительной модели (не норма ВК)','sum'],
 ['elec','ЭОМ · квартирная составляющая','кВт','СП 256, п.7.1.2, табл.7.1: k × n × Pуд (k=1 при 1–5 квартирах); условие типовых квартир, арифм. свод домов, не общий ввод; без Pр.с, Pс, коммерции','sum'],
 ['water','Жилое водопотребление','м³/сут','СП 30, табл. А.2 (районы I–II; III–IV региональная норма по прим. 1): U × '+(profile?.total??'—')+' / 1000','sum'],
 ['hot','Жилая ЦГВС','м³/сут','СП 30, табл. А.2 (районы I–II; III–IV региональная норма по прим. 1): U × '+(profile?(profile.hot??0):'—')+' / 1000','sum'],
 ['cold','Жилая ХВС','м³/сут','Общая вода − ЦГВС','sum'],
 ['sewer','К1 · жилой ориентир','м³/сут','СП 30, п.5.13: Qсут воды при отсутствии полива и иных потерь; условный баланс, не весь ЖК','sum'],
 ['hour','Вода · оценочный максимум часа','м³/ч',hourEstimateRef,'estimate'],
 ['peak','Вода · максимум секунды','л/с','СП 30, пп.5.2–5.4, прил. Б: нужны N, U, qmax и состав приборов. Без них не рассчитывается.','peak'],
 ['hotHour','ГВС · оценочный максимум часа','м³/ч',hourEstimateRef,'estimate'],
 ['hotHeat','ГВС · нагрев воды без потерь','кВт','СП 30, п.5.12: 1,16 × qг,max × (65−5); qг,max по табл.5.2, без потерь. Не полная заявка на тепло.','estimate'],
 ...(conf.analog==='yes'?[
 ['heat','ОВ · ориентир по площади квартир','кВт','НЕ СП: площадь квартир × '+conf.heatRate+' Вт/м² / 1000; не весь отапливаемый объём','sum'],
 ['commerce','ЭОМ · ориентир коммерции','кВт','НЕ СП: площадь коммерции × '+conf.commerceRate+' кВт/м²; не смешанный ввод','sum']]:[])
 ];
 const totals={};for(const [id,, , ,mode] of defs){
  totals[id]=houseData.length&&mode==='sum'?sum(houseData.map(h=>h.values[id])):null;
 }
 if(totals.apartments>0&&known(totals.area))totals.avg=totals.area/totals.apartments;
 Object.assign(totals,(({hour,hotHour,hotHeat})=>({hour,hotHour,hotHeat}))(hourEstimate(totals.people,conf.waterProfile)));
 return {houses:houseData,totals,defs,config:conf,climate:climatic[city]??null};
}
function syncTEP(houses,entries,profile=null){
 const out=entries.map(e=>({...e})),src=houses.map(M.normalize),stats={added:0,filled:0,skipped:0};
 for(const v of src){
  const matches=out.filter(e=>e.name===v.name);
  if(src.filter(h=>h.name===v.name).length!==1||matches.length>1){stats.skipped++;continue}
  let e=matches[0];if(!e){e={name:v.name};out.push(e);stats.added++}
  const values={apartments:v.apartments,avgArea:v.apartments>0&&v.area>0?v.area/v.apartments:null,people:v.population};
  for(const [k,val] of Object.entries(values)){if(val!==null&&String(e[k]??'').trim()===''){e[k]=val;stats.filled++}}
  if(profile){
   for(const [k,val] of Object.entries({stove:profile.stove,waterProfile:profile.waterProfile})){if(val&&String(e[k]??'').trim()===''){e[k]=val;stats.filled++}}
   // No confirmation flags are inferred. Explicit profile acceptance is not confirmation of the design.
  }
 }
 return {entries:out,stats};
}

// The passport deliberately keeps scenario estimates, detailed results, and TUs on separate bases.
const P=typeof module==='object'?require('./planning-engine.js'):root.PlanningEngine;
const R=typeof module==='object'?require('./regional.js'):root.Regional;
const passportSystems=[
 ['ЭОМ / ТП',['elec','mixed','tp'],'Схема вводов, Pр.с, Pс, коммерция, cos φ, резерв и состав ТП'],
 ['Водоснабжение',['waterAll','hour','peak'],'Группы потребителей, число и расход приборов, прочая вода; схема вводов'],
 ['Канализация К1',['sewer','sewerHorizontal'],'Баланс воды и стоков, полив, трасса, N приборов, максимальный расход стока'],
 ['Теплоснабжение / ОВ',['heatAll'],'Отопление по помещениям, ограждения, температуры, вентиляция, потери ГВС'],
 ['Дождевая канализация',['storm'],'Метеоданные q20, A, n, z, t, площадь водосбора и период P'],
 ['Наружное ПТ',['fire','fireVolume'],'Этажность, строительный объём, степень огнестойкости, пожарные сценарии'],
 ['ВПВ / АУПТ',['vpv','aup'],'Высота и назначение, ПК, сценарии и гидравлический расчёт'],
 ['ДУ / ПД',['smoke','pressure'],'Противодымные системы, зоны, проёмы, расчёт утечек и расходов'],
 ['Газоснабжение',['gas'],'Тип источника тепла, газовые приборы, паспорт и подтверждённый состав']
];
// Scenario data are transient. Neither detailed entries nor stored houses are edited.
const blank23=v=>v==null||String(v).trim()==='';
function preview(s,x,config,site){
 const q=x.q,c=q.config,opt=s.opt||{},region=R.profile(opt).region;
 const allow=c.passportMode!=='tep'&&c.fillMode!=='off';
 const base=site.cases?.[1]||{},avg=pos(base.avg===undefined?P.cases[1].avg:base.avg);
 const target=int(c.target23===undefined?100:c.target23);
 const notes=[],basis=[],units=[],blocks=[];
 const num=v=>v.toLocaleString('ru-RU',{maximumFractionDigits:2});
 const stove=({electric:'Электроплиты 8,5 кВт',gas:'Природный газ',lpg:'Сжиженный газ / твёрдое топливо'})[c.stove]||'Плиты не заданы';
 const profile=stove+' · '+(G.waterProfiles[c.waterProfile]?.label||'Профиль воды не задан');
 const analog=c.analog==='yes'||(allow&&(config.analog==null||config.analog==='auto'));
 const heatRate=analog?pos(c.heatRate):null,comRate=analog?pos(c.commerceRate):null;
 if(analog&&(!heatRate||!comRate))notes.push('Проверьте удельные показатели ОВ и коммерции. Требуются положительные числа.');
 const src=x.mode==='concept'?q.houses.map(h=>({name:h.name,area:h.values.area,apartments:h.values.apartments,population:h.values.people})):s.houses||[];
 let usedSales=false,usedAvg=false,usedSplit=false,estimated=false;
 for(const [i,h] of src.entries()){
  const v=M.normalize(h),name=x.mode==='concept'&&x.grouping==='Не задана'?'Концепция ЖК':v.name,why=[],raw=q.houses[i]?.values||{};
  let area=v.area,apartments=v.apartments,pop=raw.people,split=1;
  const plan=x.mode==='concept',mix=h.method==='mix';
  const invalid=['apartments','area','population'].some(k=>!blank23(h[k])&&(!mix||k==='population')&&!(v[k]>0));
  if(!plan&&allow&&!mix&&!invalid){
   if(area==null&&v.sales>0){area=v.sales;usedSales=true;why.push('Вместо площади квартир взята площадь продаж жилья')}
   if(area==null&&apartments>0&&avg&&blank23(h.sales)&&apartments*avg<=Number.MAX_SAFE_INTEGER){
    area=apartments*avg;usedAvg=true;why.push('Площадь по числу квартир × '+num(avg)+' м²')
   }
   if(apartments==null&&area>0&&avg&&Number.isSafeInteger(Math.round(area/avg))&&Math.round(area/avg)>0){
    apartments=Math.round(area/avg);usedAvg=true;why.push('Квартиры по площади / '+num(avg)+' м² с округлением')
   }
   if(!pop&&blank23(h.population)&&c.population==='estimate'&&area>0&&apartments>0){
    const val=M.calc({...v,area,apartments},{...opt,popMode:'estimate'}).pop;
    if(val>0&&Number.isSafeInteger(val))pop=val;
   }
  }
  if(invalid)why.push('Проверьте нулевые или ошибочные жилые ТЭП. Автоподстановка отключена');
  if(mix&&(!(area>0)||!(apartments>0)))why.push('Заполните квартирографию');
  if(!plan&&!invalid&&!(area>0)&&!(apartments>0)&&!mix)why.push('Уточните площадь или количество квартир');
  if(!pop)why.push('Нет расчётного населения');
  if(!plan&&pop&&!(v.population>0)){why.push('Жители по градостроительной модели');estimated=true}
  const ungrouped=plan&&x.grouping==='Не задана';
  const suggest=ungrouped&&blank23(c.passportGroups)||!plan&&apartments>1000;
  if(suggest&&allow&&!invalid&&apartments>0&&area>0){
   split=target>0&&target<=1000?Math.ceil(apartments/target):0;
   if(split>100||split<1){split=0;why.push('Нет разбивки. Проверьте размер группы (1–1000 квартир) и предел в 100 групп на запись')}
   else{usedSplit=true;why.push(split+' усл. гр. до '+target+' кв.')}
  }else if(ungrouped||apartments>1000)split=0;
  if(x.optimizationGroups&&i===0&&!invalid){split=x.optimizationGroups.length;why.push('Условная разбивка ЭОМ из подбора, не фактические вводы');}
  const outside=mix&&(h.mix||[]).some(a=>M.n(a.count)>0&&(M.n(a.avg)<35||M.n(a.avg)>90));
  if(outside)why.push('Есть типы квартир вне диапазона 35–90 м². ЭОМ не показана');
  let power=null,generated=[];
  if(split&&apartments>0&&area>0&&!outside){
   const part=Math.floor(apartments/split),rem=apartments%split;
   let used=0,prev=0;
   const temp=Array.from({length:split},(_,j)=>{
    const count=part+(j<rem?1:0);used+=count;
    const next=pop?Math.round(pop*(used/apartments)):null;
    const population=pop?next-prev:null;prev=next;
    return {name:name+(split>1?' / гр. '+(j+1):''),apartments:count,area:area*(count/apartments),population};
   });
   if(split===1&&raw.apartments===apartments&&raw.area===area&&!ungrouped){
    generated=[{name,values:raw}];power=raw.elec;
   }else{
    const t=quick(temp,opt,{...c,population:'actual',analog:'no'},region,opt.region);
    power=t.totals.elec;generated=t.houses;
   }
   if(power==null)why.push('Проверьте площадь квартир, регион и профиль ЭОМ');
  }else if(!ungrouped&&apartments<=1000&&pop)generated=[{name,values:{...raw,elec:null}}];
  for(const g of generated)units.push([g.name,...['apartments','people','elec','hour','peak','hotHour','hotHeat'].map(k=>x.optimizationGroups&&['people','hour','peak','hotHour','hotHeat'].includes(k)?null:g.values[k]??null)]);
  const water=pop&&G.waterProfiles[c.waterProfile]?pop*G.waterProfiles[c.waterProfile].total/1000:null;
  const hot=water!=null?pop*(G.waterProfiles[c.waterProfile].hot??0)/1000:null;
  blocks.push({area,apartments,pop,power,water,hot});
  basis.push([name,v.area,v.apartments,area,apartments,pop,power,water,(plan?'Концепция. ':'')+(why.join('. ')|| (mix?'Квартирография и ТЭП':'Введённые ТЭП'))]);
 }
 const total=k=>blocks.length?sum(blocks.map(b=>b[k])):null;
 const water=total('water'),hot=total('hot'),area=total('area'),commercial=x.rows[7][2];
 const est=hourEstimate(total('pop'),c.waterProfile);
 const vals={apartments:total('apartments'),area,people:total('pop'),elec:total('power'),water,hot,cold:water!=null&&hot!=null?water-hot:null,sewer:water,hour:est.hour,hotHour:est.hotHour,hotHeat:est.hotHeat,heat:heatRate&&area>0?area*heatRate/1000:null,commerce:comRate&&known(commercial)?commercial*comRate:null};
 if(x.landSource.includes('ЕГРН')||x.landSource.startsWith('Концепция:'))notes.push('Источник площади — '+x.landSource+'.');
 if(usedSales)notes.push('Площадь продаж принята как приближение площади квартир. Уточните площадь без летних помещений.');
 if(usedAvg)notes.push('Средняя площадь для пропусков из базового сценария участка — '+num(avg)+' м².');
 if(usedSplit)notes.push('Условная разбивка до '+target+' квартир на группу. Жители распределены пропорционально. Схему вводов нужно уточнить.');
 if(estimated)notes.push('Численность при пропусках оценена по градостроительной модели.');
 if(vals.elec==null&&blocks.length)notes.push('Нет полного свода квартирной ЭОМ. Причины указаны по каждому дому.');
 if(vals.water==null&&blocks.length)notes.push('Для жилого расхода воды нужны население и профиль ВК по всем домам.');
 const powerNote=vals.elec==null?'Недостаточно данных. Проверьте основания по домам.':'Сумма по группам ('+units.length+'). Общедомовые нагрузки, коммерция и подбор ТП учитываются отдельно.';
 const rows=[
 ['Квартиры','шт.',vals.apartments,usedAvg?'С учётом оценки по средней площади':'По выбранной базе'],
 ['Площадь квартир','м²',area,usedSales?'Включает оценку по площади продаж':usedAvg?'С учётом средней площади':'По выбранной базе'],
 ['Жители','чел.',vals.people,x.mode==='concept'?'Прогноз по сценарию':estimated?'Включена оценка по градостроительной модели':'По ТЭП'],
 ['ЭОМ квартир','кВт',vals.elec,powerNote],
 ['Вода для жилья','м³/сут',water,'ХВС и ЦГВС вместе. Без коммерции и полива'],
 ['В том числе ХВС','м³/сут',vals.cold,'Вода для жилья за вычетом ЦГВС'],
 ['В том числе ЦГВС','м³/сут',hot,'По выбранному профилю ВК'],
 ['Стоки К1','м³/сут',water,'Жилой баланс без полива и других потерь'],
 ['Вода · оценочный максимум часа ЖК','м³/ч',est.hour,hourEstimateRef+(est.row?' Kч='+est.k+' (строка '+est.row+' чел.).':'')],
 ['ГВС · оценочный максимум часа ЖК','м³/ч',est.hotHour,hourEstimateRef+(est.row?' Kч='+est.kh+' (строка '+est.row+' чел.).':'')],
 ['ГВС · пиковая мощность нагрева без потерь','кВт',est.hotHeat,'СП 30, п.5.12: 1,16 × Qг,max × (65−5); потери и иные нагрузки отдельно'],
 ...(analog?[
 ['ОВ квартир','кВт',vals.heat,'Допущение вне СП · площадь квартир × '+(heatRate?num(heatRate):'—')+' Вт/м² / 1000'],
 ['ЭОМ коммерции','кВт',vals.commerce,'Допущение вне СП · площадь коммерции × '+(comRate?num(comRate):'—')+' кВт/м²']]:[])];
 const provenance=[usedSales?'Площадь продаж':'',usedAvg?'Средняя квартира '+num(avg)+' м²':'',usedSplit?'Группы до '+target+' кв.':'',estimated?'Оценка населения':''].filter(Boolean).join(' · ')|| (x.mode==='concept'?'Сценарий участка':'Данные ТЭП');
 return {vals,rows,profile,provenance,analog,notes,basis,units,usedSplit,heatRate,comRate,
  basisHead:['Дом / группа','Исх. м²','Исх. кв.','Принято м²','Принято кв.','Жители','ЭОМ кв., кВт','Вода, м³/сут','Источник и допущения'],
  unitHead:['Расчётная группа','Кв.','Чел.','ЭОМ кв., кВт','Вода, м³/ч','Вода, л/с','ГВС, м³/ч','ГВС без потерь, кВт']};
}

// An illustrative resource balance. It never sets connection parameters or TU values.
function resources(s,x){
 const d=x.study,v=x.auto.vals,r=d.selected,c=x.q.config,raw=s.planning?.util||{};
 const permitted=d.assumed&&d.balanced&&c.fillMode!=='off'&&x.auto.analog;
 const hint='Параметры из примера 0.23 и профиля ЖК. Расход стоков по умолчанию равен расходу воды. Значения требуют проверки по проекту. Не использовать для подбора оборудования и заявки на ТУ.';
 const defaults=permitted?{pop:v.people,q:v.apartments,heated:v.area,comm:r.commercial,runoff:d.land/10000,
 water:G.waterProfiles[c.waterProfile]?.total,waterComm:10,sewerFactor:1,kwFlat:v.elec!=null&&v.apartments>0?v.elec/v.apartments:null,electricFactor:1,
 kwComm:x.auto.comRate,kwOther:30,cosPhi:.9,reserveFactor:1.15,tpRating:630,heatRate:x.auto.heatRate,ventRate:10,dhwRate:known(v.hotHeat)&&v.people>0?v.hotHeat*1000/v.people:null,rain:80,runoffCoeff:.6,source:hint}:{};
 const inputs={...defaults},manual=[];
 for(const [k,val] of Object.entries(raw))if(!blank23(val)){inputs[k]=val;manual.push(k)}
 if(!blank23(raw.q)&&n(raw.q)!==v.apartments&&blank23(raw.kwFlat))inputs.kwFlat=null;
 const z=P.utilities(inputs);
 const f=k=>String(n(inputs[k])??'—').replace('.',',');
 const data=[
 ['Вода с коммерцией','м³/сут',z.water,'Жители × '+f('water')+' л/сут и коммерция × '+f('waterComm')+' л/(м²·сут)'],
 ['Стоки с коммерцией','м³/сут',z.sewer,'Условный коэффициент стока '+f('sewerFactor')+' от общей воды'],
 ['Активная мощность','кВт',z.electric,(manual.includes('kwFlat')?'Квартиры × '+f('kwFlat')+' кВт':'ЭОМ квартир')+' × '+f('electricFactor')+', коммерция × '+f('kwComm')+' кВт/м² и прочие '+f('kwOther')+' кВт'],
 ['Полная мощность с резервом','кВА',z.kva,'Активная мощность × '+f('reserveFactor')+' / '+f('cosPhi')],
 ['Вентиляция','кВт',z.vent,'Условная отапливаемая площадь × '+f('ventRate')+' Вт/м²'],
 ['ГВС · нагрев без потерь','кВт',z.dhw,manual.includes('dhwRate')?'Ручной аналог: жители × '+f('dhwRate')+' Вт/чел.':'Оценочный максимум часа по СП 30 табл. 5.2, п.5.12; расчёт при 65/5 °C, потери отсутствуют в модели'],
 ['Тепло по удельным показателям','кВт',z.thermal,f('heated')+' м² × '+f('heatRate')+' Вт/м², вентиляция (аналог) и нагрев ГВС без потерь; не расчёт мощности присоединения'],
 ['Ливневый сток','л/с',z.storm,'Водосбор в га × '+f('rain')+' л/(с·га) × '+f('runoffCoeff')]];
 return {permitted,inputs,manual,z,hint:hint+(manual.length?' Есть ручные значения в разделе «Нагрузки».':'')+(!z.valid?' Ошибка параметров.':''),
 rows:permitted?data:[]};
}

// 0.50: conditional apartment power groups from the optimizer, not physical houses or RSO inlets.
function optimizationGroups(s,houses,land){
 const saved=s.planning?.optimization49,r=saved?.candidate,part=r?.engineering?.part;
 if(!saved||!r||!Array.isArray(part)||part.length<1||part.length>1000||!part.every(x=>Number.isSafeInteger(x)&&x>0)||houses.length!==1||houses[0].method!== 'direct'||s.opt?.scope!=='shared'||saved.region!==s.opt?.region||saved.cad!==s.gip?.land?.cad||saved.cad!==s.planning?.site?.cad||!Number.isFinite(land)||Math.abs(land-saved.land)>.01)return null;
 const h=houses[0],v=M.normalize(h),same=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-6;
 if(!same(v.apartments,r.housing)||!same(v.area,r.sales)||!same(v.sales,r.sales)||!same(v.population,r.population)||!same(v.gfa,r.gfa)||!same(v.footprint,r.footprint)||!same(v.commercial,r.commercial)||!same(n(h.floors),r.floors)||part.reduce((a,b)=>a+b,0)!==v.apartments||part.length!==r.engineering.groups||part.some((a,i)=>a!==Math.floor(v.apartments/part.length)+(i<v.apartments%part.length?1:0)))return null;
 return part.slice();
}
function passport(s={},config={}){
 const opt=s.opt||{},houses=Array.isArray(s.houses)?s.houses:[],p=R.profile(opt),cfg={...quickDefaults,...config},entries=s.gip?.normative?.entries||[],limits=s.gip?.normative?.limits||{};
 const study=P.study(s,cfg),{land,landSource,hasTEP,site}=study,t=M.aggregate(houses,M.options(s,opt),s.shared||{},s.audit||{});
 const mode=study.concept?'concept':'tep',warnings=[...study.warnings],parcel=s.gip?.land||{};
 const optGroups=mode==='tep'?optimizationGroups(s,houses,land):null;
 let source=mode==='tep'?'Введённые ТЭП (нагрузки — сценарий)':'Расчётная концепция, не проект',scenario=null,concepts=[],grouping='Не задана',q,conceptError=null;
 if(mode==='concept'){
  if(!(land>0))conceptError='Для предварительного паспорта введите площадь ЗУ в ТЭП или в разделе концепции.';
  else if(parcel.vri==='prohibited')conceptError='Автоматическая концепция МКД при указанном ВРИ отключена.';
  else{
   const z=study.z;if(z.error)conceptError=z.error;
   else{
    concepts=z.rows.map((v,i)=>({i,...v}));const idx=['0','1','2'].includes(String(cfg.passportCase))?Number(cfg.passportCase):1;scenario=z.rows[idx]||null;
    if(!scenario||scenario.error||!(scenario.q>0))conceptError=scenario?.error||'В выбранном сценарии нет расчётных квартир.';
    else{
     source='Концепция: '+scenario.name;
     const count=int(cfg.passportGroups);
     let synth=[];
     if(count>0&&count<=100&&count<=scenario.q){
      const size=Math.floor(scenario.q/count),r=scenario.q%count;let used=0,basePop=0;
      for(let i=0;i<count;i++){const a=size+(i<r?1:0);used+=a;const cum=Math.round(scenario.forecastPop*used/scenario.q),pop=cum-basePop;basePop=cum;synth.push({name:'Условный ввод '+(i+1),apartments:a,area:scenario.area*a/scenario.q,population:pop,commercial:scenario.commercial*a/scenario.q});}
      grouping=count+' условных равномерных вводов; не схема сети';
     }else{
      if(String(cfg.passportGroups??'').trim()!=='')warnings.push('Число условных вводов должно быть целым от 1 до 100 и не больше количества квартир.');
      synth=[{name:'Концепция ЖК (без деления на вводы)',apartments:scenario.q,area:scenario.area,population:scenario.forecastPop,commercial:scenario.commercial}];
     }
     q=quick(synth,opt,cfg,p.region,opt.region);
     q.houses.forEach(h=>{h.source='Расчётная численность концепции';if(grouping==='Не задана')for(const [id,,, ,m] of q.defs)if(m==='peak'||id==='elec')h.values[id]=null});
     if(grouping==='Не задана')q.totals.elec=null;
     warnings.push('Уточнить по документам и генплану — '+((scenario.missing||[]).join(', ')||'условия размещения')+'.');
     if(grouping==='Не задана')warnings.push('Для исходного расчёта ЭОМ и пиков ВК требуется схема вводов. Автоматическая разбивка служит только для оценки.');
    }
   }
  }
  if(conceptError)warnings.push(conceptError);
  q=q??quick([],opt,cfg,p.region,opt.region);
 }else{
  q=quick(houses,opt,cfg,p.region,opt.region);
  grouping='По записям ТЭП. Схема присоединения требует проверки';
  if(optGroups){
   const v=M.normalize(houses[0]),synth=optGroups.map((a,i)=>({name:'Условная группа ЭОМ '+(i+1),apartments:a,area:v.area*a/v.apartments}));
   const ep=quick(synth,opt,cfg,p.region,opt.region);
   q.totals.elec=ep.totals.elec;q.houses[0].values.elec=ep.totals.elec;
   q.defs=q.defs.map(d=>d[0]==='elec'?[...d.slice(0,3),d[3]+'; группировка подбора '+optGroups.join('+')+' квартир — не схема вводов',d[4]]:d);
   source='Условный сценарий подбора; не проектные ТЭП';
   grouping='Квартирная ЭОМ · '+optGroups.length+' условных групп ('+optGroups.join('+')+'); ВК по общей численности. Не вводы.';
   warnings.push('Квартирная мощность рассчитана по условным группам подбора. Подтвердите реальную схему вводов; не мощность присоединения.');
  }else if(s.planning?.optimization49){
   source='Изменённый условный вариант подбора · группировка отозвана';
   warnings.push('Исходные ТЭП или контур подбора изменились. Условные группы ЭОМ больше не применяются; оценка по актуальным записям.');
  }
  if(!hasTEP)warnings.push('ТЭП не заполнены. Выберите режим «Только ЗУ» либо добавьте дома.');
 }
 const details=mode==='tep'?entries.map((x,i)=>({name:x.name||'Ввод '+(i+1),rows:calc(x,p.region,opt.region)})):[];
 // Detailed connections can differ from TEP houses. Never merge scopes merely by name.
 const picked=details.flatMap((d,i)=>d.rows.filter(r=>known(r.value)||known(r.limit)||known(r.project)||r.id==='gas'&&entries[i]?.gasMode==='auto').map(r=>({name:d.name,...r})));
 const common=mode==='tep'?commonTP(entries,limits,p.region).filter(r=>known(r.value)||known(r.limit)||known(r.project)):[];
 const full=passportSystems.map(([label,ids,need])=>{const available=details.filter(d=>ids.some(k=>d.rows.some(r=>r.id===k&&known(r.value)))).length;return {label,available,entries:details.length,need,status:available?'Есть данные по '+available+' из '+details.length+' вводов; не подтверждение полноты':'Нужны исходные данные'}});
 const rows=[
  ['Площадь ЗУ','га',land>0?Math.round(land/100)/100:null,landSource],
  ['Домов (ТЭП)','шт.',mode==='tep'&&hasTEP?houses.length:null,'Количество записей ТЭП; не количество вводов'],
  ['Квартиры','шт.',q.totals.apartments,source],
  ['Площадь квартир','м²',q.totals.area,source],
  ['Средняя квартира','м²',q.totals.avg,'Площадь квартир / квартиры'],
  ['Жители','чел.',q.totals.people,mode==='concept'?'Расчётная заселённость сценария':q.houses.map(h=>h.name+': '+h.source).join('; ')],
  ['Общая поэтажная площадь','м²',mode==='concept'?(conceptError?null:scenario?.gfa??null):t.v.gfa,source],
  ['Коммерческая площадь','м²',mode==='concept'?(conceptError?null:scenario?.commercial??null):t.v.commercial,source],
  ['Наружная температура','°C',q.climate?.t??null,q.climate?'СП 131.13330.2025, табл. 5.1 · '+q.climate.station:'Требуется подтверждённая климатическая станция'],
  ...q.defs.filter(([id])=>!['apartments','area','avg','people'].includes(id)).map(([id,label,unit,formula,m])=>[label,unit,q.totals[id],formula+(m==='peak'?' · нет свода пиков ЖК, см. вводы':'')])
 ];
 if(!q.climate)warnings.push('Климатическая станция не установлена: не подменять соседним городом.');
 if(mode==='tep'&&details.length)warnings.push('Подробные расчёты и ТУ приведены отдельно по расчётным присоединениям; они не объединяются с условными нагрузками ТЭП.');
 if(mode==='concept'&&entries.length)warnings.push('Существующие подробные расчёты не относятся к этой концепции и не включены в её паспорт.');
 const balance=mode==='tep'?aggregate(entries,p.region,limits,opt.region).filter(r=>known(r.limit)):[];
 if(mode==='tep'&&!entries.length){
  for(const [id,label,unit] of [['elec','Жилые вводы','кВт'],['waterAll','Вода','м³/сут'],['sewer','К1','м³/сут'],['heatAll','Тепло','кВт']]){
   if(n(limits[id])!=null)balance.push({id,label,unit,limit:n(limits[id]),value:null,project:null,delta:null,projectDelta:null,formula:'ТУ ЖК',ref:'Указано пользователем',status:'Нет подробного расчёта для сопоставления'});
  }
 }
 if(s.planning?.optimization49&&mode!=='tep')source='Условный вариант подбора · пересчёт концепции';
 const x={study,mode,source,land,landSource,scenario,concepts,grouping,optimizationGroups:optGroups,q,rows,full,picked,common,balance,warnings,available:full.filter(x=>x.available>0).length};
 x.auto=preview(s,x,config,site);x.resources=resources(s,x);
 return x;
}

function water31(u,nfix,type='total',method='upper'){
 const [day,rate,q0,qh]=({total:[180,11.6,.3,300],hot:[70,6.5,.2,200],cold:[110,5.1,.2,200]})[type];
 const U=int(u),N=int(nfix),daily=U>0?U*day/1000:null,P=N>0&&U>0?rate*U/(3600*q0*N):null,Ph=N>0&&U>0?rate*U/(qh*N):null;
 const a=alpha31(N,P,method),ah=alpha31(N,Ph,method);
 return {type,U,N,rate,q0,qh,daily,average:daily==null?null:daily/24,P,Ph,np:P==null?null:N*P,nph:Ph==null?null:N*Ph,a,ah,second:a==null?null:5*q0*a,hour:ah==null?null:.005*qh*ah}
}
function example31(){return {method:'upper',fire:'',common:false,sample:true,rows:[{name:'Учебный дом · I этап',u:150,n:300,nh:null,nc:null,fl:10,vol:18000},{name:'Учебный дом · II этап',u:100,n:200,nh:null,nc:null,fl:8,vol:12000}]}}
function stage31(cfg){
 function run(t,group=false){
 const u=t.u,nn=t.n,h=t.nh,c=t.nc;
 const calc=(k,v)=>{const a=water31(u,v,k,cfg.method);if(v==null&&k!=='cold'){const e=hourEstimate(u,'long');a.hour=k==='total'?e.hour:e.hotHour;a.estimate=true;}return a};
 const q=calc('total',nn),f=group?null:fire(t.fl,t.vol),duration=cfg.fire==='c0'?2:cfg.fire==='other'?3:null;
 return {name:t.name,q,hot:calc('hot',h),cold:calc('cold',c),sewer:q.daily,fire:f,volume:f!=null&&duration?3.6*f*duration:null,alt:water31(u,nn,'total',cfg.method==='linear'?'upper':'linear'),note:['n','nh','nc'].map((k,i)=>t[k]==null?['общ.','ГВС','ХВС'][i]:'').filter(Boolean).join(', ')}
 }
 const rows=cfg.rows.map(t=>run(t)),total=k=>sum(cfg.rows.map(t=>int(t[k]))),U=total('u'),daily=U>0?U*180/1000:null,shared=cfg.common&&rows.length>1?run({name:'Единый ввод · жильё',u:U,n:total('n'),nh:total('nh'),nc:total('nc')},true):null;
 return {rows,shared,daily,hot:U>0?U*70/1000:null,cold:U>0?U*110/1000:null}
}

const api={hourEstimate,hourly52,hourEstimateRef,alpha31,water31,stage31,example31,passport,quick,quickDefaults,syncTEP,n,refs,regionFactor,fire,calc,aggregate,alphaB2,waterPeak,b2,b1,gasRows,sewerTable,lookupAlpha,hourly,hotHourly,dhwHeat,climatic,temperature,thermalParts,gasDemand,mixed,transformer,compareCase,sewerK,commonTP};if(typeof module==='object')module.exports=api;else root.Engineering19=api;
})(typeof window==='undefined'?globalThis:window);
