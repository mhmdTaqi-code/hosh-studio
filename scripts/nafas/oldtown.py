"""Historic precinct. Local registration of OpenStreetMap Baghdad ways,
Geofabrik Iraq, © OpenStreetMap contributors (ODbL). Use the mapped turns,
intersections and public building outlines. All unrecorded storefront bays,
ornamental profiles and roof details are interpretative, in local metres.
"""
import json
import math
from math import pi,sin,cos,atan2
from pathlib import Path
import numpy as np
import shapely as sh
from market import pad,tint
from citylimits import street_house

# 1174891957/58, 4080033. Start at the Al Rashid side of the arch.
books=[(-642.32,220.28),(-644.1,211.1),(-647.9,194.2),(-650.8,177.8),
       (-653.,161.9),(-653.7,126.8),(-652.4,56.8),(-652.82,46.8),
       (-658.8,-34.5),(-665.,-54.9),(-669.8,-70.8)]
# 83204243, 1193034271
sarai=[(-658.8,-34.5),(-609.5,-42.6),(-588.1,-43.7),(-562.2,-43.7),(-530.4,-43.5)]
saddlers=[(-588.1,-43.7),(-588.1,-48.2),(-530.2,-48.2)]
# 82995057, 82995058. Preserve the splay of the short leg and the open
# courtyard. Don't fill an L-shaped government complex with rectangular lots.
garrison=[(-690.8,-70.3),(-675.8,-73.1),(-663.5,-39.7),(-701.,-28.3),
 (-850.2,21.4),(-850.3,11.4),(-847.2,11.3),(-847.5,1.6),
 (-758.2,-28.1),(-699.7,-42.6),(-682.2,-46.5)]
qishla=[(-849.9,-57.9),(-847.5,1.6),(-758.2,-28.1),(-682.2,-46.5),
 (-690.8,-70.3),(-675.8,-73.1),(-676.6,-77.6),(-850.0,-72.7)]
cafe=[(-662.3,-6.1),(-664.,-25.2),(-665.9,-27.1),(-668.2,-27.7),(-679.2,-24.4),(-678.8,-2.8)]
# The small riverfront mosque sits on the west side of the bridgehead.
wazir=[(-570.,-69.),(-571.3,-59.6),(-548.1,-59.4),(-546.8,-68.8)]
clock=(-773.8,-67.3)
# Al Mamoun, west-side market wall and the cleared space between both souqs.
mamun=[(-526.6,201.6),(-530.,174.2),(-531.9,148.1),(-532.2,127.1),
       (-531.4,97.5),(-529.1,64.3),(-526.4,30.4),(-524.25,4.1),(-523.,-36.9)]
# Al Rashid above Mutanabbi
further=[(-542.,228.95),(-558.4,227.1),(-614.2,224.4),(-641.1,226.),(-701.4,236.75)]
forecourt=[(-696.,-80.),(-676.,-77.6),(-669.4,-55.9),(-650.3,-59.0),(-639.1,-86.65),(-672.2,-88.9)]

def line(points,d):return sh.LineString(points).buffer(d,cap_style=2,join_style=2)
def clearance():
    import murjan,qadi
    # Separate the mapped pedestrian network from car roads, including the
    # cross passages to Warraqin, al-Sarrajin and the garrison entrance.
    return sh.union_all([
        qadi.square_mask(),murjan.space(),line(books,12.7),line(sarai,7.5),line(saddlers,4.4),
        *[sh.Polygon(p).buffer(.32,join_style=2) for p in [garrison,qishla,cafe,wazir,forecourt]],
        sh.Polygon([(-581,-75),(-580,-52),(-541,-52),(-541,-78)]),
        line([(-700,-22.2),(-658.8,-34.5)],4.1),
        line(mamun,8.3),line(further,14.5),
        sh.box(-655,-89,-601,-73),sh.box(-546,-91,-521,-53),
        sh.box(-861,-93,-522,-76),sh.box(-595,-74,-569,-52),sh.box(-575,-77,-539,-51.25)
    ],grid_size=.01).buffer(.13)

def roads_exclusion():
    return sh.union_all([line(books,5.4),line(sarai,3.43),line(saddlers,2.4),line(mamun,3),
       sh.Polygon(garrison),sh.Polygon(qishla),sh.Polygon(forecourt),sh.Polygon(cafe),
       line([(-700,-22.2),(-658.8,-34.5)],3.85),sh.Polygon(wazir),street_house()],grid_size=.02)

def two(a,b):
    d=np.asarray(b,dtype=float)-a
    return float(np.hypot(*d)),atan2(d[1],d[0])

class Fabric:
    def __init__(self,m,Bay):
        self.m=m;self.Bay=Bay
        self.solid=[];self.walk=[];self.green=[];self.trees=[];self.events=[]
        self.materials={}
        for k,v in {
          'buff':(200,164,112),'gold':(188,147,86),'light':(220,193,148),
          'face':(204,170,124),'umber':(152,125,90),'tan':(183,146,97),
          'pale':(229,215,188),'lime':(216,205,184),'cream':(231,222,204),
          'shadow':(92,78,61),'reveal':(66,61,54),'ash':(147,140,127),
          'coal':(58,58,50),'chalk':(242,234,218),'metal':(53,62,61),
          'oak':(144,90,53),'wood':(104,59,38),'date':(80,49,33),
          'patina':(32,125,129),'jade':(20,97,99),'brass':(185,146,88),
          'grass':(117,139,79),'turf':(103,132,72),'leaf':(82,109,51),
          'roof':(198,183,158),'tile':(211,199,175),'edge':(160,143,122),
          'pane':(97,139,149),'gloss':(129,152,157),'dark':(69,96,100),
          'stair':(197,175,143),'cap':(205,210,199),'shade':(185,186,171),
          'blue':(37,75,119),'ice':(181,209,212),'zinc':(156,158,146),'terra':(149,73,54),
          'glaze':(205,225,220)
        }.items():self.materials[k]=tint(m,list(v),6 if k in ['pane','gloss','dark'] else 1 if k=='glaze' else 0)
    def __getitem__(self,key):return self.materials[key]
    def bay(self,p,a=0):return self.Bay(self.m,*p,cos(a),sin(a))
    def span(self,p,q):
        l,a=two(p,q)
        return self.bay((np.array(p)+q)*.5,a),l
    def xy(self,b,u,v):
        return (b.origin[:2]+np.array([u,v])@b.axes[:2,:2]).tolist()
    def axes(self,b,u,v,a=0):
        return self.bay(self.xy(b,u,v),math.atan2(b.axes[0,1],b.axes[0,0])+a)
    def rect(self,b,x,y,w,d):
        return [self.xy(b,x+a*w/2,y+c*d/2) for a,c in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    def box(self,b,x,y,w,d,z,h,key,solid=False):
        b.slab(x,y,w,d,z,h,self[key])
        if solid:self.solid.append(self.rect(b,x,y,w,d))
    def event(self,k,b,u,v,z,w,h,i=0):
        x,y=self.xy(b,u,v)
        self.events.append([k,x,y,atan2(b.axes[0,1],b.axes[0,0]),z,w,h,i])


    def solid_poly(self,g,z,h,key,top='roof'):
        pad(self.m,g,z+h,self[top],z,self[key])
        self.solid.append(list(g.exterior.coords)[:-1])
    def paving(self,g,z,key,bottom=-.074,green=False):
        pad(self.m,g,z,self[key],bottom,self['edge'])
        for part in sh.get_parts(g):
            if part.geom_type!='Polygon':continue
            if not part.interiors:
                polygons=[list(part.exterior.coords)[:-1]]
            else:polygons=[list(v.exterior.coords)[:-1] for v in sh.get_parts(sh.constrained_delaunay_triangles(part))]
            for f in polygons:self.walk.append([round(z*100),f])
            if green:self.green.extend(polygons)
    def tree(self,p,h,d,kind=1,z=.113):
        x,y=p
        self.trees.append([x,y,h+z,d,z-.132,kind])
    def face(self,b,points,mat):
        v=np.array(points)@b.axes+b.origin
        for i in range(2,len(v)):
            self.m.added.append([self[mat],*v[0],*v[i-1],*v[i]])
    def post(self,b,u,v,r,z,h,key='lime',n=10,R=None,solid=False):
        top=r if R is None else R
        k=np.arange(n+1)*(2*pi/n)+pi/n
        lower=np.c_[np.cos(k)*r+u,np.sin(k)*r+v,np.full(n+1,z)]
        upper=np.c_[np.cos(k)*top+u,np.sin(k)*top+v,np.full(n+1,z+h)]
        self.face(b,lower[-2::-1],key);self.face(b,upper[:-1],key)
        for i in range(n):self.face(b,[lower[i],lower[i+1],upper[i+1],upper[i]],key)
        if solid:self.solid.append(self.rect(b,u,v,r*2,r*2))
    def arch(self,b,u,v,w,d,spring,rise,z1,key='light',band=.09,stone='buff',point=.0,n=14,open_above=False):
        def points(half,high):
            for i in range(n+1):
                a=pi*i/n
                yield (u-half*cos(a),spring+high*sin(a)*(1-point*abs(cos(a))))
        outer=list(points(w*.5+band,rise+band))
        inner=list(points(w*.5,rise))
        a=v-d*.5;c=v+d*.5
        for i in range(n):
            x,z=outer[i];X,Z=outer[i+1];x1,z1a=inner[i];x2,z2=inner[i+1]
            for y in (a,c):
                if not open_above:self.face(b,[(x,y,z),(X,y,Z),(X,y,z1),(x,y,z1)],key)
                if band:self.face(b,[(x1,y,z1a),(x2,y,z2),(X,y,Z),(x,y,z)],stone)
            self.face(b,[(x1,a,z1a),(x1,c,z1a),(x2,c,z2),(x2,a,z2)],stone)
        if not open_above:self.box(b,u,v,w+2*band,d,z1,.03,key)
    def pitched(self,b,x,y,width,d,z,rise,key):
        for s in (-1,1):
            l=x-width/2;r=x+width/2
            self.face(b,[(l,y,z+rise),(l,y+s*d/2,z),(r,y+s*d/2,z),(r,y,z+rise)],key)
        for a in (x-width/2,x+width/2):self.face(b,[(a,y-d/2,z),(a,y+d/2,z),(a,y,z+rise)],key)
    def panes(self,b,x,y,z,w,h,frame='wood',light='dark',count=3):
        self.box(b,x,y,w,.11,z,h,frame)
        self.box(b,x,y-.061,w-.145,.037,z+.077,h-.155,light)
        for j in range(1,count):
            self.box(b,x+w*(j/count-.5),y-.094,.051,.051,z+.073,h-.146,frame)
        self.box(b,x,y-.093,w-.105,.054,z+h*.74,.076,frame)
        self.box(b,x,y-.052,w+.14,.195,z-.069,.085,'light')
    def export(self):
        def tidy(x):
            if isinstance(x,(list,tuple,np.ndarray)):return [tidy(v) for v in x]
            if isinstance(x,(float,np.floating)):return round(float(x),4)
            return x
        p=self.m.root/'oldtown-walk.json'
        p.write_text(json.dumps(tidy([self.walk,self.green,self.solid,self.trees]),separators=(',',':')))
        Path('public/nafas/oldtown-data.js').write_text('// Street furniture and lettering. Generated from scripts/nafas/oldtown.py\nexport const details='+json.dumps(tidy(self.events),separators=(',',':'))+'\n')
        print('historic quarter',len(self.events),'details,',len(self.solid),'footprints',len(self.trees),'trees')


def gate(f):
    # View to Al Rashid from inside the pedestrian precinct. Pair of fluted
    # cream shafts with dark capitals in front of the two turquoise inlays.
    b=f.bay((-643.08,216.42),-.211)
    B=f.box
    for s in (-1,1):
        u=s*3.545
        B(b,u,0,1.23,1.22,-.13,10.285,'light',True)
        B(b,u,0,1.335,1.321,-.039,.466,'tan')
        B(b,u,0,1.32,1.32,10.152,.137,'buff')
        for side in [-1,1]:
            for z in [.89,3.751,6.688,9.027]:
                s1=f.axes(b,u,side*.642)
                f.face(s1,[(-.161,0,z),(0,0,z-.278),(.161,0,z),(0,0,z+.271)],'patina')
            for z,Z in [(1.216,3.436),(4.08,6.38),(7.01,8.734)]:
                pts=[(u,side*.632,z),(u-.114,side*.632,z+.226),(u-.114,side*.632,Z-.233),(u,side*.632,Z),(u+.114,side*.632,Z-.233),(u+.114,side*.632,z+.226)]
                f.face(b,pts,'patina')
        t=s*2.814
        B(b,t,0,.69,.7,.042,.65,'light',True)
        f.post(b,t,0,.315,.689,4.84,'pale',16,.252,True)
        f.post(b,t,0,.329,5.486,.253,'metal',12,.406)
        B(b,t,0,.838,.811,5.718,.214,'metal')
        B(b,t,0,.868,.873,5.92,.134,'face')
        for side in (-1,1):f.event('sconce',b,t,side*.379,4.041,.41,.91,side)
    f.arch(b,0,0,4.61,1.187,6.035,2.353,10.005,'buff',.575,'gold',.475,24)
    B(b,0,0,5.89,1.274,9.998,.131,'light')
    for j in (0,1):
        side=f.axes(b,0,0,j*pi)
        f.event('poem',side,0,-.634,9.455,5.793,1.034)
        for t in (-1,1):
            B(side,t*2.29,-.24,.29,.399,10.07,.165,'coal')
            B(side,t*2.29,-.451,.224,.036,10.113,.131,'chalk')
    # A fine raised lozenge field in the spandrels leaves the opening clear.
    for i in range(13):
        u=(i-6)*.405
        y=max(0.,1.-(u/2.305)**2)**.5
        height=6.035+2.353*y*(1.-.475*min(1,abs(u/2.305)))
        for j in range(6):
            z=8.62-j*.409
            if z<height+.377:break
            for side in (-1,1):
                for d in (-1,1):
                    f.face(b,[(u-.208,side*.602,z),(u,side*.602,z+.205*d),(u,side*.608,z+.153*d),(u-.154,side*.608,z)],'light')
                    f.face(b,[(u+.208,side*.602,z),(u,side*.602,z+.205*d),(u,side*.608,z+.153*d),(u+.154,side*.608,z)],'light')

def house(f,b,L,D,h,idx,kind):
    # Exterior is -Y. Keep a narrow shopping gallery behind the column line.
    B=f.box
    stone=['light','face','pale','buff','cream','lime','face'][idx%7]
    timber=['wood','date','oak','wood','metal'][idx%5]
    if kind=='sarai':stone=['face','light','buff'][idx%3]
    shop=kind in ('books','sarai','rashid','bridge')
    gallery=kind in ('rashid','bridge','books')
    depth=(1.39 if kind=='books' else 1.78) if gallery else .115
    ground=3.92 if gallery else 3.38
    B(b,0,(D+depth)/2,L,D-depth,-.104,h+.104,stone,True)
    if gallery:B(b,0,depth*.5,L,depth+.019,ground,h-ground,stone)
    B(b,0,D*.5,L+.051,D+.16,h,.181,'roof')
    B(b,0,-.023,L+.05,.257,h+.162,.412,stone)
    B(b,0,-.06,L+.06,.292,h+.556,.084,'light')
    for s in [-1,1]:
        B(b,s*(L-.126)*.5,.5*D,.213,D,h+.167,.41,stone)
    if D>3.7 and idx%3!=0:
        B(b,L*.217,.65*D,2.295,2.122,h+.171,1.484,stone)
        B(b,L*.217,.65*D,2.373,2.279,h+1.645,.131,'lime')
        for k in range(7):B(b,L*.217,.65*D-1.082,1.35,.074,h+.714+k*.095,.059,'ash')
    n=max(1,round(L/(3.415 if gallery else 2.825)))
    w=L/n
    B(b,0,-.126,L+.027,.36,ground-.08,.174,'light')
    for j in range(n):
        u=w*(j+.5)-L*.5
        k=idx*3+j
        if gallery:
            for x in [u-w/2+.215]+([u+w/2-.235]if j==n-1 else []):
                # one stone drum per bay and two outside piers
                B(b,x,.132,.448,.51,-.077,.453,'edge',True)
                f.post(b,x,.132,.216,.371,ground-.663,'cream' if k%5 else 'light',10,.161,True)
                B(b,x,.133,.425,.41,ground-.357,.181,'coal')
                B(b,x,.133,.54,.49,ground-.182,.183,'light')
        if shop:
            off=depth-.067
            B(b,u,off,w-.19,.226,.076,ground-.282,timber)
            B(b,u,off-.129,w-.323,.094,.25,ground-1.04,'dark')
            if kind in ('sarai','books'):
                f.event('books',b,u,off-.214,1.529,w-.443,2.43,k)
            for v in [-.38,0,.38]:
                B(b,u+v*(w-.24),off-.211,.075,.092,.17,ground-.906,timber)
            B(b,u,off-.188,w-.15,.273,.088,.17,'edge')
            B(b,u,off-.135,w-.04,.299,ground-.91,.675,timber)
            f.event(kind+'name',b,u,off-.294,ground-.571,w-.126,.553,k)
            if kind=='books' and k%3!=0:
                # Books on open tables in the pedestrian street.
                f.event('table',b,u,-.73,.062,min(w*.78,2.43),.822,k)
                f.solid.append(f.rect(b,u,-.73,min(w*.78,2.43),.842))
                if k%7==0:f.event('cloth',b,u,-.53,.064,2.85,2.9,k)
            if kind=='sarai' and k%4!=2:
                f.event('table',b,u,-.531,.064,min(w*.76,2.25),.685,k)
                f.solid.append(f.rect(b,u,-.531,min(w*.76,2.25),.70))


        storeys=max(0,round((h-ground)/3.4))
        for level in range(storeys):
            dz=(h-ground)/storeys
            z=ground+level*dz
            screen=level==0 and idx%4==2 and gallery
            balcony=(level==0 and idx%4 in (1,3) and gallery)
            B(b,u,-.111,w+.012,.288,z+dz-.166,.13,'tan')
            if screen:
                f.box(b,u,-.389,w-.224,.791,z+.412,dz-.622,timber)
                f.box(b,u,-.428,w-.082,.915,z+.327,.121,'wood')
                f.box(b,u,-.432,w-.024,1.063,z+dz-.29,.139,'date')
                f.panes(b,u,-.809,z+.67,w-.358,dz-1.345,timber,'dark',6)
                for l in range(13):B(b,u+(l-6)*(w-.368)/13,-.865,.027,.147,z+dz-.606,.341,'oak')
                for s in (-1,1):B(b,u+s*w*.295,-.235,.117,.605,z+.156,.216,'wood')
            else:
                height=dz-(.775 if balcony else 1.346)
                f.panes(b,u,-.084,z+(.153 if balcony else .762),w*(.68 if k%3 else .544),height,timber,'gloss' if k%4==2 else 'dark',4 if w>3 else 3)
                if k%2:
                    B(b,u,-.157,w*.79,.344,z+dz-.589,.119,stone)
                    if gallery:
                        for sign in (-1,1):
                            B(b,u+sign*w*.393,-.105,.096,.19,z+.3,dz-.57,'light')
                if balcony:
                    B(b,u,-.54,w-.261,1.197,z+.012,.151,'pale')
                    B(b,u,-1.092,w-.33,.063,z+1.11,.066,'metal')
                    B(b,u,-1.092,w-.33,.047,z+.245,.047,'metal')
                    for t in range(14):B(b,u+(t-6.5)*(w-.33)/13,-1.088,.025,.037,z+.164,.965,'metal')
                    for s in (-1,1):
                        B(b,u+s*(w-.33)*.5,-.578,.062,1.058,z+1.107,.066,'metal')
                        for v in range(6):B(b,u+s*(w-.33)*.5,-v*.175-.121,.035,.025,z+.161,.951,'metal')
    if kind!='sarai':f.event('sconce',b,.39-L*.5,-.42,3.49,.4,.804,0)

def blocks(f,path,intervals,distance,depth,kind,idx=0):
    # No houses across surveyed cross streets. Intervals run along the axis
    # and come from the centreline chainage, not an arbitrary world grid.
    road=sh.LineString(path)
    for s,spans in intervals:
        for a,b in spans:
            if b-a<2.14:continue
            n=max(1,round((b-a)/(11.2 if kind!='sarai' else 8.7)))
            for k in range(n):
                t=a+(b-a)*k/n;end=t+(b-a)/n
                p=road.interpolate(t).coords[0];q=road.interpolate(end).coords[0]
                bb,W=f.span(p,q) if s==1 else f.span(q,p)
                x=f.axes(bb,0,distance)
                H={'sarai':[4.41,6.72,4.54,5.46], 'books':[7.64,8.02,7.38,10.82,7.54],
                    'bridge':[7.51,10.54,11.26,7.67,8.11], 'rashid':[8.1,10.76,8.4,7.82,8.65]}[kind][idx% (4 if kind=='sarai' else 5)]
                house(f,x,W-.124,depth-.412*(idx%3),H,idx,kind)
                idx+=1

def vaulted(f,path,width,start,end,base=4.95,rise=1.24):
    l=sh.LineString(path)
    # Subdivide at every bend. Both adjacent frames share the same end
    # points even at the change from a diagonal to the final straight bay.
    stations=[start,*[l.project(sh.Point(p)) for p in path if start<l.project(sh.Point(p))<end],end]
    knots=[start]
    for a,b in zip(stations,stations[1:]):
        n=max(1,round((b-a)/3.45))
        for j in range(1,n+1):knots.append(a+j*(b-a)/n)
    prev=None
    for num,t in enumerate(knots):
        p=l.interpolate(t)
        _,a=two(l.interpolate(t-.076).coords[0],l.interpolate(t+.076).coords[0])
        b=f.bay(p.coords[0],a+pi*.5)
        if num%2==1 and width>4.41:
            f.box(b,0,0,.024,.039,base+rise-.592,.592,'metal')
            f.event('pendant',b,0,0,base+rise-.869,.333,.616)
        ring=[]
        for j in range(13):
            v=pi*j/12
            pos=f.xy(b,width*.5*cos(v),0)
            ring.append(np.array([*pos,base+rise*sin(v)]))
        for s in (-1,1):
            u=s*(width/2-.059)
            f.box(b,u,0,.092,.103,.044,base,'metal',True)
            f.box(b,u,0,.181,.212,base-.223,.36,'tan')
        f.arch(b,0,0,width-.134,.11,base,rise-.076,base+rise+.007,'glaze',.058,'metal',0,12,True)
        if prev:
            world=f.bay((0,0))
            for i in range(12):
                m='glaze' if 3<=i<=8 else 'cap'
                f.face(world,[prev[i],prev[i+1],ring[i+1],ring[i]],m)
                if i%3==0:
                    off=np.array([0,0,-.071])
                    f.face(world,[prev[i]+off,prev[i],ring[i],ring[i]+off],'metal')
        prev=ring


def shabandar(f):
    # Café on the outside of the bend, immediately before the Sarai passage.
    B=f.box
    g=sh.Polygon(cafe)
    b,W=f.span(cafe[1],cafe[0])
    f.solid_poly(g,-.18,6.68,'face')
    pad(f.m,g.buffer(.22,join_style=2),6.64,f['light'],6.42,f['tan'])
    pad(f.m,sh.LineString(g.exterior.coords).buffer(.133,join_style=2),7.2,f['light'],6.6,f['buff'])
    for i in range(7):
        x=W*((i+.5)/7-.5)
        w=W/7
        B(b,x,-.091,w-.06,.235,.049,4.282,'date')
        f.panes(b,x,-.246,.48,w-.26,3.408,'wood','dark',5)
        B(b,x,-.311,w-.375,.123,.154,.743,'wood')
        for j in (-1,1):
            B(b,x+j*w*.177,-.388,w*.323,.043,.231,.572,'date')
            B(b,x+j*w*.177,-.421,w*.264,.048,.281,.461,'wood')
        for z in (1.06,1.889,2.536,3.07):
            B(b,x,-.369,w-.34,.049,z,.054,'oak')
        f.panes(b,x,-.07,4.82,w-.482,1.134,'wood','gloss',6)
        f.arch(b,x,-.193,w-.37,.136,5.621,.341,6.25,'face',.085,'light',.24,8)
        for s in [-1,1]:
            u=x+s*(w/2-.104)
            f.post(b,u,-.284,.097,.095,3.97,'wood',8)
            B(b,u,-.272,.237,.33,3.825,.34,'oak')
        if i%2==0:f.event('sconce',b,x,-.532,3.312,.37,.786)
    for z,h,d in [(.054,.139,.781),(3.92,.188,.935),(4.124,.303,.52),(4.394,.16,.752),(6.258,.153,.538)]:
        B(b,0,-.214,W+.117,d,z,h,'wood' if z<5 else 'tan')
    B(b,0,-.644,4.89,.241,3.721,1.026,'date')
    f.event('cafe',b,0,-.794,4.229,4.718,.887)
    for i in (-2,-1,1,2):
        f.event('tea',b,3.56*i,-1.45,.065,2.88,1.22,i)
        f.solid.append(f.rect(b,3.56*i,-1.45,2.47,1.13))
    # Continue the short facade around toward Al Sarai.
    for a,c in zip(cafe[1:4],cafe[2:5]):
        bb,L=f.span(c,a)
        count=round(L/2.46)
        for j in range(count):
            u=((j+.5)/count-.5)*L
            f.panes(bb,u,-.051,.65,L/count-.45,2.95,'wood','dark',4)
            f.arch(bb,u,-.121,L/count-.41,.126,3.21,.382,3.87,'face',.121,'light',.22,8)

def streetcorner(f):
    # Two rows of timber sash windows above the pavement arcade behind
    # the statue, and broad projecting white lips turning the corner.
    from murjan import edges
    p=street_house().buffer(-2.32,join_style=2).buffer(2.32,quad_segs=5)
    core=p.buffer(-1.878)
    f.paving(p,.051,'tile')
    f.solid_poly(core,-.164,4.371,'shadow')
    pad(f.m,p.buffer(-.17),11.741,f['roof'],4.051,f['face'])
    for z in (4.018,7.755,11.527):
        pad(f.m,p.buffer(.214),z+.257,f['chalk'],z,f['cream'])
        pad(f.m,p.buffer(.241),z+.302,f['pale'],z+.247,f['pale'])
    pad(f.m,p.exterior.buffer(.139),12.578,f['pale'],11.809,f['face'])
    pad(f.m,p.exterior.buffer(.193),12.665,f['chalk'],12.565,f['cream'])
    top=f.bay((-540.07,262.313),.148)
    f.box(top,0,0,6.421,6.53,11.681,2.103,'cream')
    f.box(top,0,0,6.946,6.944,13.766,.181,'chalk')
    for i,(b,L) in enumerate(edges(f,p)):
        n=max(1,round(L/2.955))
        if L<1.255:
            if i%3==0:
                f.post(b,0,.221,.174,.024,4.014,'cream',12,solid=True)
            continue
        for k in range(n):
            u=((k+.5)/n-.5)*L
            f.post(b,u,.208,.182,.022,4.14,'cream',12,solid=True)
            f.post(b,u,.208,.25,.035,.41,'ash',12)
            f.post(b,u,.208,.295,3.72,.312,'chalk',12)
            for z in (4.799,8.538):
                w=min(L/n-.336,1.228)
                f.panes(b,u,.113,z,w,2.219,'wood','reveal',2)
                f.box(b,u,.024,w+.257,.207,z+2.179,.136,'tan')
                f.box(b,u,.024,w+.22,.207,z-.117,.152,'light')
    for i,(b,L) in enumerate(edges(f,core)):
        if L<1.12:continue
        n=max(1,round(L/3.458))
        for j in range(n):
            u=L*((j+.5)/n-.5)
            f.panes(b,u,-.052,.139,L/n-.239,2.819,'metal','dark',3)
            f.box(b,u,-.114,L/n-.108,.23,3.06,.649,'wood')
            f.event('rashidname',b,u,-.243,3.37,L/n-.199,.502,2*i+j)


def mosque(f):
    # Al-Wazir. Ochre brick with patterned blue tile insets. The river
    # facade, the three court arches, drum and gallery are separate pieces.
    B=f.box
    g=sh.Polygon(wazir)
    b,L=f.span(wazir[2],wazir[1])
    f.solid_poly(g,-.161,7.621,'buff')
    pad(f.m,g.buffer(.2,join_style=2),7.55,f['light'],7.24,f['gold'])
    pad(f.m,sh.LineString(g.exterior.coords).buffer(.121,join_style=2),8.12,f['light'],7.459,f['gold'])
    court=sh.Polygon([(-576,-73),(-575,-52),(-545.6,-52),(-545.6,-73)])
    f.paving(court,.089,'tile')
    for i in (-1,0,1):
        x=i*6.32
        B(b,x,-1.337,6.34,2.803,6.87,.484,'buff')
        f.arch(b,x,-2.48,5.37,.576,3.391,2.51,6.978,'gold',.333,'patina',.289,16)
        for s in [-1,1]:
            B(b,x+s*2.976,-2.48,.571,.652,.05,3.41,'buff',True)
            B(b,x+s*2.976,-2.48,.697,.77,3.11,.293,'light')
            B(b,x+s*2.704,-2.82,.153,.15,.073,3.325,'jade')
            B(b,x+s*2.935,-2.82,.058,.15,.073,3.15,'blue')
        f.panes(b,x,-.235,.088,2.442,3.94,'wood','date' if i==0 else 'dark',3)
        if i==0:
            for s in [-1,1]:
                for z in [.326,1.733]:
                    B(b,s*.568,-.347,.988,.043,z,1.297,'oak')
                    B(b,s*.568,-.378,.897,.029,z+.073,1.154,'wood')
                B(b,s*.162,-.422,.048,.121,.883,.431,'brass')
                f.event('sconce',b,s*1.56,-.29,2.09,.251,.547)
        f.arch(b,x,-.343,2.425,.215,3.2,.885,4.19,'buff',.09,'light',.26)
        B(b,x,-2.785,6.03,.141,6.46,.408,'blue')
        B(b,x,-2.787,6.28,.174,7.25,.168,'light')
        for j in range(-17,18):
            u=x+j*.161
            f.face(b,[(u-.068,-2.861,6.663),(u,-2.864,6.791),(u+.068,-2.861,6.663),(u,-2.864,6.535)],'light')
    f.event('wazir',b,0,-2.89,6.654,4.72,.418)
    r,R=f.span(wazir[3],wazir[0]);r=f.axes(r,0,0,pi)
    for i in range(7):
        x=R*(i-3)/7
        f.panes(r,x,-.074,1.77,1.813,3.946,'wood','dark')
        f.arch(r,x,-.179,1.832,.144,4.857,.89,6.31,'buff',.162,'light',.26)
    # Round corbelled gallery, fluted glazed cap and tiled dome.
    for x,y,rad,z in [(-558.7,-64.5,4.201,8.912),(-548.2,-60.37,1.434,22.775)]:
        c=f.bay((x,y))
        if z>20:
            for low,high,p,t,col in [(.025,7.967,1.39,1.315,'tan'),(7.967,15.34,1.27,1.02,'face'),
                (15.34,16.58,1.04,1.86,'light'),(16.58,17.01,1.88,1.77,'blue'),(17.01,17.88,1.77,1.73,'patina'),
                (17.85,18.05,1.77,1.87,'light'),(17.98,z,.832,.74,'buff')]:
                f.post(c,0,0,p,low,high-low,col,24,t,low<1)
            for i in range(16):
                a=f.axes(c,0,0,i*pi/8)
                B(a,0,-1.075,.143,.053,10.35,4.04,'patina')
                B(a,0,-1.524,.169,.402,16.197,.565,'gold')
                B(a,0,-.791,.183,.094,19.957,1.485,'shadow')
                B(a,0,-1.735,.13,.107,17.12,.79,'light')
            for low,dim in [(9,1.29),(10.33,1.225),(14.32,1.107),(15.,1.09),(21.91,.904),(22.5,.967)]:
                f.post(c,0,0,dim,low,.182,'blue',24)
            f.post(c,0,0,.916,z,2.05,'patina',24,.115);H=z+2.06
        else:
            f.post(c,0,0,rad*.981,7.425,z-7.42,'face',36)
            for a in range(18):
                v=f.axes(c,0,0,pi*a/9)
                B(v,0,-rad*.977,.493,.127,7.865,.789,'dark')
                B(v,0,-rad*.989,.082,.096,7.85,.874,'wood')
            for j in range(10):
                t=pi*j/20;u=t+pi/20
                f.post(c,0,0,rad*cos(t),z+rad*sin(t),rad*(sin(u)-sin(t)),['blue','jade','patina','jade','patina','patina','jade','blue','patina','brass'][j],36,rad*cos(u))
            H=z+rad
        f.post(c,0,0,.076,H-.091,1.56,'brass')
        for j in range(3):f.post(c,0,0,.221-j*.054,H+j*.438,.279,'brass',12,.093)


def streets(f):
    # Beige cut stone with double perimeter strips, thresholds and small
    # square brass-edged medallions at changes of alignment.
    model=f.m
    paths=sh.union_all([line(books,5.81),line(sarai,2.82),line(saddlers,2.13),line([(-561.91,-43.72),(-561.91,-56.05)],4.61),line(mamun,2.13),
        sh.Polygon(forecourt),line([(-700,-22.2),(-658.8,-34.5)],3.85),
        line([(-530.4,-43.5),(-523.1,-39.6)],2.75),
        line([(-530.2,-48.2),(-522.45,-45.11)],1.86),
        line([(-652.33,56.8),(-629.75,56.22)],2.425),line([(-669,126.8),(-637,126.8)],2.16)],grid_size=.01)
    f.paving(paths,.062,'tile')
    for route,d in [(books,3.46),(sarai,1.09),(mamun,1.319),(saddlers,.816)]:
        for a,g,k in [(d,.127,'edge'),(d-.214,.044,'tan')]:
            bands=line(route,a).difference(line(route,a-g))
            pad(model,bands,.074+(d<2)*.004,f[k])
    road=sh.LineString(books)
    for n,t in enumerate([8.35,36.4,58.8,77.31,94.32,116.5,142.9,164.6,186.8,207.5,229,255.91,276.64]):
        loc=road.interpolate(t)
        _,a=two(road.interpolate(t-.77).coords[0],road.interpolate(t+.77).coords[0])
        b=f.bay(loc.coords[0],a)
        for s in [-1,1]:
            pad(model,sh.Polygon(f.rect(b,s*.739,0,.079,6.38)),.073,f['edge'])
        for d,k in [(.89,'edge'),(.727,'cream'),(.577,'tan'),(.46,'tile'),(.275,'edge')]:
            c=f.axes(b,0,0,pi/4)
            p=sh.Polygon(f.rect(c,0,0,d,d))
            pad(model,p.difference(sh.Polygon(f.rect(c,0,0,max(.0001,d-.085),max(.0001,d-.085)))),.078,f[k])
    for t in [(-528.12,178.),(-530.3,147.),(-530.43,116.),(-529,86.),(-526.4,49.),(-524.1,16.),(-522.38,-13.)]:
        b=f.bay(t)
        f.event('lantern',b,0,0,.068,1.,4.5)
        f.solid.append(f.rect(b,0,0,.317,.317))

def market(f):
    blocks(f,books,[(1,[(7.35,25.7),(27,56),(62,91.4),(97,161.5),(167.4,199),(202,252.9),(260.62,273.15)]),
        (-1,[(7.3,24),(25,56),(62,91),(98,137),(140,171),(178,219.7)])],4.83,7.53,'books')
    blocks(f,sarai,[(1,[(6,49.87),(50.28,71.2),(71.5,96.9),(97.65,129)]),
        (-1,[(6,49.8),(50.22,69.6)])],2.36,5.2,'sarai')
    blocks(f,saddlers,[(-1,[(6.6,24.75),(36.23,62)])],1.57,3.62,'sarai')
    vaulted(f,sarai,4.74,5,129,4.15,1.02)
    vaulted(f,saddlers,3.16,6.55,61.99,3.775,.826)
    for i in range(18):
        u=-584.31+i*3.061
        if i in (6,7,8,9,13):continue
        c=f.bay((u,-46.19+.0027*(u+584)))
        f.box(c,0,0,3.05,1.03,.014,4.28,'buff',True)
        for j in range(2):
            b=f.axes(c,0,0,j*pi)
            f.box(b,0,-.52,2.977,.165,.111,3.38,'wood')
            f.event('books',b,0,-.617,1.582,2.807,2.562,i+j)
            f.event('sarainame',b,0,-.628,3.115,2.918,.544,i+j)
    blocks(f,mamun,[(-1,[(2.4,21),(27,52),(54,79),(83,115),(122,140),(148,174),(179,193),(202,237)])],1.9,6.2,'bridge',5)
    blocks(f,further,[(1,[(6,37),(41,72),(73,84),(113,155)]),
        (-1,[(8,42),(47,90),(94,122),(127,159)])],6.22,7.93,'rashid',3)
    gate(f)
    shabandar(f)
    streetcorner(f)
    mosque(f)

def precinct(model,Bay):
    import qishla as complex_
    f=Fabric(model,Bay)
    f.events.extend(getattr(model,"bankseals",[]))
    streets(f)
    market(f)
    complex_.build(f)
    import landing
    landing.build(f)
    import murjan
    murjan.build(f)
    import qadi
    qadi.build(f)
    qadi.square(f)
    import qasim
    qasim.build(f)
    import basins
    basins.build(f)
    import annex
    annex.build(f)
    import shops
    shops.build(f)
    f.export()
    return f

