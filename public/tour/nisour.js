export function registerTunnels(places,chips){
 const names=[null,['الأردن إلى القادسية','Jordan to Qadisiyah'],['الأردن إلى دمشق','Jordan to Damascus'],['يافا إلى النسور','Yafa to Nisour'],['يافا إلى بيروت','Yafa to Beirut'],['بيروت إلى يافا','Beirut to Yafa']]
 const types={entry:['المدخل','Entrance'],curve:['الداخل','Inside'],exit:['المخرج','Exit']}
 for(const v of cameras){
  const i=v.index
  const id='tube'+i+v.exit,part=types[v.exit],v1=names[i]
  chips[id]=part
  places[id]={n:'city',p:v.p,a:v.a,h:v1,c:'01    /    NISOUR     •     0'+i,width:32,zoom:61,interior:true,under:i,
    d:[part[0]+' من مستوى السيارة. المقطع والتشطيبات تقريبية.',part[1]+' from a driver’s viewpoint. Profile and finishes are illustrative.'],
    o:['beirut','tube'+i+'entry','tube'+i+'curve','tube'+i+'exit','nisour'],pins:[],
    photo:i===5?'beiruttube':i===4?'westbeirut':'easternportal'}
 }
 for(const k of ['beirut','beirutfront','underpass']){
   const list=places[k].o
   if(list)list.splice(list.indexOf('beirut')+1,0,'tube5entry')
 }
}
const cameras=

[{"p": [917.788, -1072.108, -6.591], "a": [932.787, -1072.34, -7.523], "exit": "entry", "index": 5}, {"p": [1046.74, -1066.624, -12.933], "a": [1061.29, -1063.935, -12.872], "exit": "curve", "index": 5}, {"p": [1174.011, -1041.683, -8.978], "a": [1188.971, -1042.892, -7.854], "exit": "exit", "index": 5}, {"p": [1159.461, -992.754, -4.949], "a": [1144.044, -992.436, -4.982], "exit": "entry", "index": 4}, {"p": [1092.517, -1008.774, -5.043], "a": [1080.324, -1017.765, -4.982], "exit": "curve", "index": 4}, {"p": [1044.125, -1052.436, -5.043], "a": [1029.949, -1058.48, -4.982], "exit": "exit", "index": 4}, {"p": [1148.652, -1015.322, -4.856], "a": [1133.29, -1015.514, -4.982], "exit": "entry", "index": 3}, {"p": [1117.94, -1018.374, -5.043], "a": [1103.336, -1023.049, -4.982], "exit": "curve", "index": 3}, {"p": [1086.365, -1033.43, -5.043], "a": [1075.324, -1044.002, -4.982], "exit": "exit", "index": 3}, {"p": [922.741, -1242.19, -4.639], "a": [937.756, -1242.464, -4.982], "exit": "entry", "index": 2}, {"p": [986.601, -1238.034, -5.043], "a": [1001.096, -1232.974, -4.982], "exit": "curve", "index": 2}, {"p": [1039.48, -1196.949, -5.043], "a": [1048.405, -1184.704, -4.982], "exit": "exit", "index": 2}, {"p": [908.331, -1253.728, -3.588], "a": [923.155, -1256.123, -4.602], "exit": "entry", "index": 1}, {"p": [976.933, -1272.419, -5.043], "a": [989.874, -1279.18, -4.982], "exit": "curve", "index": 1}, {"p": [993.77, -1281.939, -5.043], "a": [1005.043, -1291.46, -4.982], "exit": "exit", "index": 1}]
