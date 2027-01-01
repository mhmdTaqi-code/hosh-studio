"""Infill for the unfenestrated, retained houses in NAFAS.

Use the two triangles of each original wall, test its outward clearance
against the adjacent extrusions and divide the exposed run into bays.
Only anonymous context shells carry class 3. No courtyard, arcade,
heritage opening or architectural project entrance is eligible.
"""
import numpy as np
import shapely as sh
from collections import Counter

def exposed(points, normal, roofs, tree, tops, bottom):
    # Test half a metre in front of the glass AND at the wall. Cut out
    # party walls even where two differently-sized properties share a side.
    d=points[1]-points[0]
    width=np.linalg.norm(d)
    axis=d/width
    path=sh.Polygon([points[0]+normal*.055,points[1]+normal*.055,
                     points[1]+normal*1.13,points[0]+normal*1.13])
    hit=tree.query(path,predicate='intersects')
    hit=hit[tops[hit]>bottom+.45]
    intervals=[]
    for q in sh.intersection(path,roofs[hit]):
        projected=(sh.get_coordinates(q)-points[0])@axis
        if len(projected)>0:
            intervals.append((projected.min(),projected.max()))
    start=0
    for a,b in sorted(intervals):
        if a-start>=2.73:yield start,a
        start=max(start,b)
    if width-start>=2.73:yield start,width

def finish(faces,palette):
    lookup=np.asarray([m[0] for m in palette],dtype=int)
    ix=np.where(lookup[faces[:,0].astype(np.int32)]==3)[0]
    pts=faces[ix,1:].reshape(-1,3,3).astype(float)
    normal=np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0])
    rise=np.ptp(pts[:,:,2],1)
    up=(normal[:,2]>1e-5)&(rise<.02)
    roof=sh.polygons(pts[up,:,:2])
    tops=pts[up,:,2].max(1)
    tree=sh.STRtree(roof)
    sides=np.where((rise>.1)&(abs(normal[:,2])<.0001))[0]
    assert len(sides)%2==0
    assert np.allclose(pts[sides[::2]].max(1),pts[sides[1::2]].max(1),atol=.002)
    extra=[];remove=[];stats=Counter()
    def paint(tag,*rgb):
        c=[tag,*rgb]
        if c not in palette:palette.append(c)
        return palette.index(c)
    # Keep the solid shell and recessed pane resident. Fine hardware
    # streams only on approach, independent of the survey block.
    frame=[paint(8,*clr) for clr in [(84,72,57),(75,65,52),(85,83,72),(84,59,45)]]
    glass=[paint(6,*clr) for clr in [(87,117,121),(76,97,101),(140,160,152),(101,130,134)]]
    wood=[paint(3,*clr) for clr in [(119,77,53),(127,87,61),(73,99,87)]]
    light=paint(8,221,202,168)
    lip=paint(8,168,146,111)
    flank=paint(3,168,146,111)
    recess=paint(3,132,115,91)
    for i,j in sides.reshape(-1,2):
        p=pts[i]
        z=p[:,2].min();H=rise[i]
        # Keep the short chamfers, attic fragments and party walls solid.
        if H<2.69:continue
        uv=np.unique(p[:,:2],axis=0)
        if len(uv)!=2:continue
        a,b=uv
        w=np.linalg.norm(b-a)
        if w<2.73:continue
        n=normal[i,:2]/np.linalg.norm(normal[i,:2])
        if (b[1]-a[1])*n[0]-(b[0]-a[0])*n[1]<0:a,b=b,a
        origin=a;delta=(b-a)/w
        def point(x,h,d):
            return (origin[0]+delta[0]*x+n[0]*d,origin[1]+delta[1]*x+n[1]*d,h)
        def quad(color,a,b,c,d):
            extra.extend(([color,*a,*b,*c],[color,*a,*c,*d]))
        def rect(color,x0,x1,h0,h1,d=0):
            if x1-x0>.005 and h1-h0>.005:
                quad(color,point(x0,h0,d),point(x1,h0,d),point(x1,h1,d),point(x0,h1,d))
        def ring(color,x0,x1,h0,h1,w,d):
            rect(color,x0-w,x1+w,h0-w,h0,d)
            rect(color,x0-w,x1+w,h1,h1+w,d)
            rect(color,x0-w,x0,h0,h1,d)
            rect(color,x1,x1+w,h0,h1,d)

        mat=int(faces[ix[i],0])
        seed=int(abs(a[0]*149+a[1]*229+mat*273))
        levels=max(1,int(H/3.371+.5))
        height=H/levels
        painted=False
        storeys=[]
        for level in range(levels):
            floor=z+height*level
            bays=[]
            for lo,hi in exposed([a,b],n,roof,tree,tops,floor):
                width=hi-lo
                if width<3.37 and seed%4==0:continue
                # The preserved houses are quieter than the continuous
                # commercial arcade. Leave space for the piers and lintels.
                count=max(1,int((width-.414)/(4.15+.166*(seed%5))+.51))
                pitch=width/count
                for l in range(count):
                    mid=lo+pitch*(l+.5)
                    door=(level==0 and floor<.08 and l==0 and width>5.11 and seed%5 in (1,2))
                    size=min(height*.397,pitch*.446,1.29+.111*(seed%3))*.5
                    if door:size=min(.733,size)
                    top=floor+min(3.178,height*(.795-.018*(seed%2)))
                    bot=max(.108,floor+.098) if door else floor+max(.788,(top-floor)*.372)
                    assert top-bot>1 and mid-size>lo+.626 and mid+size<hi-.626
                    bays.append((mid-size,mid+size,bot,top,door,l))
            storeys.append((floor,bays))
            if bays:painted=True
        if not painted:continue
        remove.extend([ix[i],ix[j]])
        stats['walls']+=1
        for floor,bays in storeys:
            nextZ=floor+height;left=0.
            for u,v,B,T,door,unit in bays:
                assert u>left and v<w
                rect(mat,left,u,floor,nextZ)
                rect(mat,u,v,floor,B);rect(mat,u,v,T,nextZ)
                left=v
                # Recess the glazing into the wall, with connected reveals,
                # a transom, two opening lights and a projecting stone sill.
                depth=-.129
                for x in (u,v):
                    quad(flank,point(x,B,0),point(x,T,0),point(x,T,depth),point(x,B,depth))
                for y in (B,T):
                    quad(recess if y==T else flank,point(u,y,0),point(v,y,0),point(v,y,depth),point(u,y,depth))
                style=frame[seed%len(frame)]
                color=wood[seed%len(wood)] if door else glass[(seed+unit//2)%len(glass)]
                rect(color,u,v,B,T,depth)
                ring(style,u+.073,v-.073,B+.071,T-.071,.072,depth+.023)
                mid=(u+v)*.5
                h=B+.759*(T-B)
                rect(style,u+.069,v-.069,h-.027,h+.027,depth+.029)
                rect(style,mid-.027,mid+.027,B+.061,h-.025,depth+.028)
                if door:
                    for s in (u+.147,mid+.138):
                        ring(style,s+.036,s+.5*(v-u)-.304,B+.226,h-.176,.019,depth+.037)
                else:
                    l,r=u-.104,v+.104
                    quad(light,point(l,B,.101),point(r,B,.101),point(r,B,0),point(l,B,0))
                    rect(light,l,r,B-.093,B,.101)
                    quad(lip,point(l,B-.093,0),point(r,B-.093,0),point(r,B-.093,.101),point(l,B-.093,.101))
                    for x in (l,r):
                        quad(lip,point(x,B,.101),point(x,B,0),point(x,B-.093,0),point(x,B-.093,.101))
                stats['doors' if door else 'panes']+=1
            rect(mat,left,w,floor,nextZ)
    print('Measured existing streets:',dict(stats))
    if not extra:return faces
    return np.concatenate([np.delete(faces,remove,axis=0),np.asarray(extra,dtype='<f4')])

