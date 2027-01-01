"""Qishla. The open court, projecting corner and clock follow the OSM
footprint. Clock shaft 4 m narrowing to 2.8 and 23 m to the finial. Arcade
rhythm, garden details and the small riverside masonry are reconstructed.
"""
import numpy as np
import shapely as sh
from math import atan2,pi,cos,sin
from oldtown import garrison,qishla,clock
from market import pad

def tower(f):
    c=f.bay(clock,-.204)
    B=f.box
    # An offset stone course, battered socle, hollow panels, narrow slits,
    # corbel table, bell openings and a hipped cap, one set per elevation.
    for w,z,h,col in [(5.24,-.05,.31,'edge'),(4.98,.26,.26,'light'),
       (4.65,.52,3.73,'buff'),(4.82,4.25,.16,'tan'),(5.,4.41,.18,'light'),
       (4.86,4.59,.15,'face'),(4.31,4.74,.24,'light'),
       (3.06,15.89,.32,'tan'),(3.41,16.21,.17,'pale'),(3.27,16.38,.16,'light'),
       (2.78,16.85,2.71,'face'),(2.91,19.56,.14,'light'),(3.,19.70,.12,'tan'),
       (2.37,19.82,1.96,'buff'),(2.52,21.78,.11,'light'),(2.6,21.89,.087,'light')]:
        B(c,0,0,w,w,z,h,col,z==-.05)
    for i in range(4):
        b=f.axes(c,0,0,i*pi/2)
        def side(r,R,z,Z,col='face'):
            f.face(b,[(-r,-r,z),(r,-r,z),(R,-R,Z),(-R,-R,Z)],col)
        side(2.35,2.12,4.75,5.1,'light');side(2.,1.4,4.91,15.93)
        side(1.61,1.398,16.5,17.14,'light')
        def r(z):return 2.-.6*(z-4.91)/11.02
        for s in (-1,1):
            B(b,s*1.936,-2.36,.395,.113,.49,3.77,'light')
            B(b,s*1.86,-2.384,.39,.155,1.12,.22,'tan')
            B(b,s*1.745,-2.392,.39,.155,3.61,.19,'light')
            x=lambda z:s*(r(z)-.35)
            f.face(b,[(x(5.2)-.25,-r(5.2)-.043,5.2),(x(5.2)+.25,-r(5.2)-.043,5.2),
                 (x(15.67)+.25,-r(15.67)-.043,15.67),(x(15.67)-.25,-r(15.67)-.043,15.67)],'light')
        for z in (5.31,8.73,12.15,15.53): B(b,0,-r(z)-.021,r(z)*2-.91,.057,z,.058,'tan')
        for z in (6.97,10.35,13.77):
            for u,h in [(-.35,0),(.35,0),(0,.27),(0,-.27)]:
                B(b,u,-r(z+h)-.019,.083,.033,z+h,.164,'shadow')
        for u in [-1.18,-.61,0,.61,1.18]:
            B(b,u,-1.515,.195,.219,15.83,.37,'light')
            B(b,u,-1.576,.213,.254,16.037,.143,'light')
        for s in [-1,1]:B(b,s*1.281,-1.396,.078,.061,17.,2.52,'light')
        f.event('dial',b,0,-1.416,18.292,2.07,2.07,i)
        f.arch(b,0,-1.23,.815,.112,20.94,.42,21.62,'buff',.075,'light',0,10)
        for s in [-1,1]:B(b,s*.451,-1.248,.084,.161,20.05,.89,'light')
        B(b,0,-1.187,.824,.082,20.08,1.34,'reveal')
        for j in range(6):B(b,0,-1.25,.78,.053,20.21+j*.122,.045,'wood')
        f.face(b,[(-1.304,-1.304,21.96),(1.304,-1.304,21.96),(0,0,22.65)],'light')
        if i==0:
            B(b,0,-2.344,1.5,.109,.48,2.44,'wood')
            for j in range(8):B(b,(j-3.5)*.178,-2.41,.019,.04,.51,2.33,'date')
            f.arch(b,0,-2.435,1.48,.088,2.72,.34,3.37,'face',.121,'light',.36)
        else:
            for u in [-1.3,1.3]:B(b,u,-2.347,.075,.053,1.11,2.42,'tan')
            for z in [1.11,3.46]:B(b,0,-2.347,2.65,.053,z,.071,'tan')
    B(c,0,0,.045,.045,22.53,.61,'metal')
    B(c,0,0,.96,.039,22.92,.04,'metal')
    f.face(c,[(-.4,0,22.92),(-.12,0,23.08),(-.12,0,22.76)],'metal')

def barracks(f):
    g=sh.Polygon(garrison)
    # Small covered gate in the eastern return from Mutanabbi into the garden.
    gate=f.bay((-668.84,-54.19),1.2177)
    opening=sh.Polygon(f.rect(gate,0,9.,5.36,25.9))
    piers=[((-847.5,1.6),(-758.2,-28.1)),((-758.2,-28.1),(-699.7,-42.6)),
        ((-699.7,-42.6),(-682.2,-46.5)),((-682.2,-46.5),(-690.8,-70.3))]
    # Colonnade facing the gardens with a walkable covered strip.
    corridor=sh.LineString([piers[0][0]]+[p[1] for p in piers]).buffer(2.44,join_style=2)
    masonry=g.difference(corridor)
    for p in sh.get_parts(masonry.difference(opening)):
        f.solid_poly(p,-.11,3.99,'buff')
    pad(f.m,masonry,8.63,f['roof'],3.88,f['buff'])
    pad(f.m,g,4.54,f['light'],4.27,f['face'])
    pad(f.m,g,8.74,f['roof'],8.36,f['light'])
    pad(f.m,sh.LineString(g.exterior.coords).buffer(.124,join_style=2),9.15,f['light'],8.66,f['buff'])
    B=f.box
    f.paving(g,.063,'tile')


    for j,(a,c) in enumerate(piers):
        b,L=f.span(a,c)
        n=round(L/3.62)
        width=L/n;w=width-.55
        for x in (-L/2,L/2):
            B(b,x,.12,.606,.6,.054,8.6,'light',True)
        for i in range(n):
            u=(i+.5)*width-L/2
            x=u-width/2
            gatebay= j==3 and -6.9<u<2.61
            for z in (.064,4.5):
                if i>0:
                    B(b,x,.09,.433,.461,z,2.97,'buff',z<1)
                    B(b,x,.09,.53,.551,z,.302,'light')
                    B(b,x,.09,.61,.581,z+2.57,.198,'light')
                f.arch(b,u,.086,w,.405,z+2.76,1.07,z+3.92,'buff',.092,'light',0,8)
                if not gatebay and i%5!=2:
                    f.panes(b,u,2.396,z+.902,.988,1.79,'wood','dark',2)
                if not gatebay and i%5==2:
                    f.panes(b,u,2.396,z+.045,1.22,2.632,'wood','wood',2)
                if z>1:
                    B(b,u,.12,w+.19,.129,z,.169,'tan')
                    B(b,u,.12,w+.15,.132,z+.84,.079,'wood')
                    for k in range(12):B(b,u+w*((k+.5)/12-.5),.11,.046,.055,z+.135,.73,'wood')
        B(b,0,.03,L+.06,.459,4.13,.16,'light')
        B(b,0,-.046,L+.08,.669,8.31,.184,'light')
    for i,(p,q) in enumerate([((-850.2,21.4),(-701,-28.3)),((-701,-28.3),(-663.5,-39.7)),((-663.5,-39.7),(-675.8,-73.1))]):
        b,L=f.span(q,p)
        n=round(L/4.11)
        for v in range(n):
            x=L*((v+.5)/n-.5)
            for z in [1.04,5.015]:
                if i==2 and z<2 and abs(x-2.09)<4.22:continue
                f.panes(b,x,-.031,z,1.405,2.45,'wood','dark',3)
                f.arch(b,x,-.105,1.39,.096,z+2.184,.267,z+2.66,'buff',.079,'light',.05,6)
        for z in [4.33,8.48]:B(b,0,-.09,L,.38,z,.178,'light')
    for s in (-1,1):
        B(gate,s*2.78,-.105,.75,.64,-.067,5.5,'light',True)
        B(gate,s*2.78,-.107,.949,.803,3.0,.213,'face')
    f.arch(gate,0,-.189,4.78,.55,3.2,1.6,5.38,'buff',.21,'light',.19)
    f.event('qishla',gate,0,-.518,5.4,3.78,.556)

def garden(f):
    # The lawn is cut around the clock, lateral walks and the shore path.
    court=sh.Polygon(qishla)
    f.paving(court,.043,'tile')
    g=court.buffer(-3.11,join_style=2)
    rotunda=sh.Point(clock).buffer(8.54,quad_segs=17)
    lanes=[sh.LineString(pts)for pts in [
        [(-683,-49),(-705,-55),(-741,-59),(-773.8,-67.3),(-837,-64)],
        [(-801,-78),(-799,-15)], [(-785,-79),(-773.8,-67.3),(-768,-25)],
        [(-742,-81),(-741,-59),(-735,-33)], [(-709,-76),(-705,-55),(-703,-41)],
        [(-849,-43),(-799,-39),(-768,-36)], [(-847,-66),(-848,-3)]]]
    g=g.difference(sh.union_all([l.buffer(1.57) for l in lanes]+[rotunda]))
    for i,p in enumerate(sh.get_parts(g)):
        if p.area<12:continue
        lawn=p.buffer(-.61,join_style=2).buffer(.54,quad_segs=3)
        f.paving(lawn,.161,'pale',.033)
        f.paving(lawn.buffer(-.197),.176,'grass' if i%3 else 'turf',.147,True)
        n=0
        for x in np.arange(p.bounds[0]+2,p.bounds[2],7.41):
            for y in np.arange(p.bounds[1]+1.91,p.bounds[3],8.38):
                if not lawn.contains(sh.Point(x,y).buffer(1.33)):continue
                palm=(n+i)%4!=1
                f.tree([x,y],(9+1.59*sin(y)) if palm else 5.42,5.5+sin(x),int(palm),.176);n+=1
    f.paving(rotunda,.069,'cream',.041)
    for d in (4.1,6.67,8.43):
        pad(f.m,sh.Point(clock).buffer(d,quad_segs=17).difference(sh.Point(clock).buffer(d-.105,quad_segs=17)),.079,f['edge'])
    for i,(x,y) in enumerate([(-796,-36),(-820,-66),(-782,-52),(-762.43,-62.24),(-733,-56),(-713,-53),(-815,-22),(-700,-58)]):
        b=f.bay((x,y),.27 if i%2 else -.1)
        f.event('lantern',b,1.94,.05,0,1,5)
        f.solid.append(f.rect(b,1.94,.05,.24,.24))
        f.event('settee',b,0,0,.048,1.99,.6)
        f.solid.append(f.rect(b,0,0,2.07,.705))
    # The brick river boundary follows the garden, not the Karkh skyline.
    for p,q in [((-850,-72.7),(-774,-74.86)),((-774,-74.86),(-676.6,-77.6))]:
        b,w=f.span(p,q)
        f.box(b,0,0,w,.319,-.12,.62,'buff',True)
        f.box(b,0,0,w,.372,.5,.084,'light')
        f.box(b,0,0,w,.061,1.103,.072,'wood')
        for t in np.linspace(-w/2,w/2,round(w/2.61)+1):f.box(b,t,0,.11,.11,.527,.704,'wood')

def build(f):
    barracks(f)
    garden(f)
    tower(f)

