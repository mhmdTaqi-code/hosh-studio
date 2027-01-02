// Off the drawing thread. Keep the two read-only grids just while requests repeat.
import {Field} from './footing.js?v=110'
let campus=null
function decode({grid,...info}){return new Field(info,grid)}
self.onmessage=({data:{id,grids,points}})=>{
 if(grids){
  campus=decode(grids[0])
  campus.inset=decode(grids[1])
 }
 self.postMessage({id,path:campus.route(...points)})
}
