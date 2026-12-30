// Destinations are walkable areas. A tower index is a Revit elevation, not a storey number.
const plaza=new Set('saipa sabarear cabside traffic bongo carrun saipawest sabafront taxis saba hilux corolla nisour beiruttube flyover highspan underthebridge overdeck underdeck linkspan westbeirut easternportal passby mosqueland arch streetfront manstreet carsandtown minarets carving cranes amanah'.split(' '))
const place={
 entry:'escalator',gallery:'bridge',walk:'bridge',bridgewalk:'bridge',baluster:'bridge',bridgeglass:'bridge',cafehall:'bridge',cafe:'bridge',
 throughroof:'sky',bridgebelow:'sky',lantern:'sky',skyglass:'sky',skywalk:'sky',skyfold:'sky',well:'sky',upper:'sky',folded:'sky',skylight:'sky',lightwell:'sky',sill:'sky',
 galleriacafe:'windows',passage:'glass',portal:'glass',raking:'glass',underwalk:'glass',crossview:'glass',longglass:'glass',
 liftentry:'elevators',along:'hall',inside:'hall',atrium:'hall',arrival:'hall',west:'westcourt',base:'westcourt',parvis:'parvis',portico:'foyer',reception:'foyer',threshold:'entrance',gates:'gatefront',westslope:'westcourt',
 east:'parking',parking:'parking',northRamp:'parking',tower:'high14',assembly:'high14',unfold:'high14',original:'high10',
 restaurant:'high10',cinema:'sky',crown:'high38',mamoun:'high14',precinct:'high14',parkinglot:'high14',radio:'high14',domes:'high14'
}
export function walkFor(id,group='',z=null){
 const m=/^[lswenv](\d{1,2})$/.exec(id)
 if(m&&+m[1]<=39)return ['parking','hall','bridge','sky','sky'][+m[1]]||'high'+Number(m[1])
 if(group==='basement'||(id==='north'&&!group))return 'parking'
 if(plaza.has(id))return 'square'
 if(Object.hasOwn(place,id))return place[id]
 if(group==='theatre')return 'sky'
 if(group==='coffee')return 'bridge'
 if(group==='mall')return 'hall'
 if(z>=30&&z<=200.1)return 'high'+Math.round((z-5.1)/5)
 if(group==='dine')return 'high10'
 if(['windows','salon'].includes(group)&&z!==0)return 'high14'
 return 'square'
}
export function walkURL(target,en,source=''){
 const query=new URLSearchParams('v=66&lite=1')
 if(en)query.set('en','1')
 if(source){query.set('via',source);query.set('start',target)}
 return 'walk.html?'+query+'#'+target
}

