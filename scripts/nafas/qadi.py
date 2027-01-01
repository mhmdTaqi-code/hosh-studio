"""Hafidh al-Kadi, opposite the Ahrar approach.
Corner location from © OpenStreetMap contributors, way 912160405.
Use the studio plot boundaries (819148+820431) instead of substituting
the raw satellite footprint. Estimate bay sizes from the 1950s photo
'File:Hafidh Al-Qadhi Square, Baghdad, 1950s.jpg' on Wikimedia Commons.
"""
import shapely as sh
from math import atan2, cos, sin
from market import pad
from murjan import edges

def plot():
    # A continuous turning ribbon between the two street alignments.
    # The first 15 m follow the changing station of the Rashid profile.
    a,b=atan2(-1.25,11),atan2(21.25,4.54)
    R=5.05
    v=(436.77,9.737)
    from math import tan
    d=R*tan((b-a)*.5)
    cx=v[0]-d*cos(a)-R*sin(a)
    cy=v[1]-d*sin(a)+R*cos(a)
    angles=[a+(b-a)*i/5 for i in range(6)]
    corner=[(cx+R*sin(t),cy-R*cos(t)) for t in angles]
    return sh.Polygon([(410.213,15.255),(424.71,11.102),*corner,
        (441.31,30.814),(427.44,32.283),(415.04,34.657)])

def build(f):
    B=f.box
    g=plot()
    # Shops are set in, maintaining a clear walk right around the corner.
    core=g.buffer(-2.32,join_style=2)
    f.solid_poly(core,-.125,4.63,'shadow')
    f.paving(g.buffer(.447,join_style=2),.041,'tile')
    for i,(b,w) in enumerate(edges(f,core)):
        n=max(1,round(w/3.45));pitch=w/n
        for j in range(n):
            u=pitch*(j+.5-n*.5)
            f.panes(b,u,-.045,.196,pitch-.154,3.111,'date','dark',max(1,round(pitch/.813)))
            B(b,u,-.105,pitch-.022,.18,.015,.131,'shadow')
            B(b,u,-.108,pitch-.023,.21,3.33,.736,'wood')
            if pitch>1.69:f.event('rashidname',b,u,-.224,3.713,pitch-.12,.612,j+2*i)
        B(b,0,-.163,w+.018,.26,4.079,.107,'light')
    # Column along alternate chords of the curve, precise stepped bases
    # and necks all bearing on the same soffit.
    for i,(b,w) in enumerate(edges(f,g)):
        if i in (3,5):continue
        n=max(1,round(w/4.594))
        for j in range(n):
            u=(j/n-.5)*w+.179
            f.post(b,u,.24,.202,-.036,4.44,'cream',12,R=.172,solid=True)
            for z,r,h,key in [(.025,.273,.427,'ash'),(.435,.245,.13,'pale'),(3.57,.196,.08,'pale'),
                              (3.763,.216,.127,'light'),(3.887,.293,.139,'pale'),(4.021,.336,.182,'cream')]:
                f.post(b,u,.24,r,z,h,key,12)
    # Three horizontal ribbons. Thin extruded lips rather than lines
    # painted on a plane. True shadow gap over both upper window rows.
    def band(z,h,ofs,key,top='pale'):
        q=g.buffer(ofs,join_style=2)
        pad(f.m,q,z+h,f[top],z,f[key])
    band(4.18,.31,.078,'cream')
    band(4.467,.21,.214,'pale')
    band(4.644,8.691,-.077,'lime','roof')
    for z in (4.666,8.466):
        band(z,1.035,.067,'cream')
        band(z+.329,.081,.118,'pale')
        band(z+.56,.082,.118,'chalk')
        band(z+.983,.072,.101,'pale')
        band(z+2.589,1.047,.081,'cream')
        band(z+3.588,.219,.112,'cream')
    band(12.25,.079,.167,'pale')
    band(12.49,.091,.172,'chalk')
    band(12.728,.101,.152,'pale')
    band(12.802,.84,.082,'cream','roof')
    band(13.621,.14,.142,'light','cream')
    for i,(b,w) in enumerate(edges(f,g)):
        count=max(1,round(w/2.53))
        bay=w/count
        for j in range(count):
            u=(j+.5-count*.5)*bay
            for row,z in enumerate((5.692,9.492)):
                width=min(bay-.231,1.53 if j%4!=2 else 1.893)
                f.panes(b,u,.027,z,width,1.565,'metal','dark' if (i+j+row)%4 else 'pane',2)
                # Projected reveals should stop at the lower edge of each lintel.
                for s in (-1,1):
                    B(b,u+width*s*.50,.019,.094,.151,z,1.566,'pale')
        if i==7:
            B(b,0,-.128,w*.735,.165,11.068,.982,'metal')
            f.event('qadi',b,0,-.218,11.566,w*.726,.915)
    # Stair penthouse and low return on the original back lot.
    b=f.bay((421.61,24.159),-.151)
    B(b,0,0,5.646,4.194,13.739,2.19,'pale')
    B(b,0,0,6.013,4.618,15.911,.173,'cream')
    for j in (-1,0,1):f.panes(b,j*1.715,-2.126,14.527,1.29,.852,'wood','dark',2)
    back=sh.Polygon([(415.29,34.752),(426.681,32.561),(427.056,48.576),(417.641,49.872)])
    f.solid_poly(back,-.07,8.436,'pale')
    pad(f.m,back.buffer(.083,join_style=2),8.461,f['roof'],8.346,f['cream'])
    for i,(b,w) in enumerate(edges(f,back)):
        if not i:continue
        n=max(1,round(w/3.44))
        for j in range(n):
            for z in (1.178,5.289):
                f.panes(b,(j+.5-.5*n)*w/n,-.039,z,1.728,1.881,'wood','dark',3)


# Paired grass plots at the actual north mouth of the junction.
# OSM ways 912160422, 912160423. Shift the south corners with the Revit
# carriageway to keep the diagonally crossing pavement clear.
GARDENS=[
 [(451.507,12.14),(465.99,15.061),(466.1,22.06),(468.31,22.93),(469.276,37.905),
  (453.11,38.225),(454.873,34.197),(455.64,30.071),(455.211,24.992),(453.58,20.069),(451.613,17.132)],
 [(482.075,14.006),(496.681,12.01),(494.592,16.556),(493.538,21.331),(494.194,26.411),
  (496.074,31.166),(499.854,36.484),(484.049,37.395)]]
lands=[sh.Polygon(g) for g in GARDENS]
# The two return buildings in PANO 112131. Sacrifice only the first part
# of the block, leaving the registered rear walls and service street intact.
HOUSES=[[(451.45,44.3),(465.4,44.35),(465.61,62.276),(451.89,62.276)],
 [(484.10,42.9),(501.85,41.10),(501.81,61.71),(484.17,61.71)]]

def square_mask():
    return sh.union_all([g.buffer(.59) for g in lands]+
            [sh.Polygon(h).buffer(.104,join_style=2) for h in HOUSES])

def square(f):
    B=f.box
    for j,g in enumerate(lands):
        f.paving(g.buffer(.582,join_style=2),.059,'tile')
        f.paving(g,.146,'grass',.039,True)
        wall=g.exterior.buffer(.098,join_style=2)
        pad(f.m,wall,.202,f['pale'],.057,f['ash'])
        for i,(b,w) in enumerate(edges(f,g)):
            # A shallow rail with occasional bronze collars. The southern
            # strip faces the pedestrian and the stair of the monument.
            if i==0 or w<.98:continue
            B(b,0,0,w+.074,.074,.191,.065,'metal')
            B(b,0,0,w+.073,.074,.943,.068,'metal')
            n=max(1,round(w/1.56))
            for u in range(n):
                x=w*(u/n-.5)
                B(b,x,0,.081,.081,.191,.894,'metal')
                B(b,x,0,.1,.098,1.067,.051,'brass')
                for k in range(1,6):B(b,x+w*k/n/6,0,.023,.023,.223,.752,'metal')
            f.solid.append(f.rect(b,0,0,w+.085,.235))
    for x,y,h,d,palm in [(457.13,27.31,7.03,4.38,1),(465.3,33.49,6.94,4.33,1),
          (464.26,20.374,3.6,3.1,0),(458.09,34.325,3.42,3.247,0),
          (486.08,18.297,6.14,4.08,1),(491.254,28.06,7.47,5.25,1),(487.603,33.711,4.403,3.724,0)]:
        f.tree((x,y),h,d,palm,.146)
    # Black tiled drum and three courses of pale stone. The double-sided
    # bronze wheel and its relief are detailed separately above the drum.
    c=f.bay((459.524,20.496),.152)
    B(c,0,0,4.302,3.582,.076,.293,'coal',True)
    for i in range(3):
        z=.335+i*.373
        B(c,0,0,4.206-i*.601,3.487-i*.484,z,.339,'cream')
        B(c,0,0,4.303-i*.601,3.586-i*.484,z+.325,.048,'pale')
    f.post(c,0,0,1.021,1.442,1.819,'coal',36)
    for i in range(4):f.post(c,0,0,1.025,1.468+i*.46,.016,'ash',36)
    f.post(c,0,0,1.087,3.248,.117,'metal',36)
    B(c,0,-1.021,.641,.093,2.007,.646,'brass')
    for j,poly in enumerate(HOUSES):turning(f,j,poly)


def turning(f,j,poly):
    # Rounded projecting corners and recessed shop galleries from the
    # field panorama, with a fine open iron balcony on the west corner.
    B=f.box
    g=sh.Polygon(poly)
    r=2.809 if j else 4.129
    front=g.buffer(-r,join_style=2).buffer(r,quad_segs=3)
    g=front.union(g.intersection(sh.box(440,54,520,65))).simplify(.014)
    inner=g.buffer(-1.728,join_style=2)
    f.solid_poly(inner,-.079,4.312,'shadow')
    f.paving(g.buffer(.064,join_style=2),.049,'tile')
    for i,(b,w) in enumerate(edges(f,inner)):
        if w<.76:continue
        n=max(1,round(w/3.7))
        for k in range(n):
            x=w*((k+.5)/n-.5);width=w/n
            f.panes(b,x,-.047,.18,width-.131,3.172,'wood','dark',max(1,round(width/.885)))
            if width>1.87:
                B(b,x,-.117,width-.06,.245,3.361,.663,'wood')
                f.event('bridgename',b,x,-.249,3.688,width-.163,.544,i+k+j)
    def course(h,z,extra,key,top='pale'):
        pad(f.m,g.buffer(extra,join_style=2),z+h,f[top],z,f[key])
    course(.36,4.114,.069,'light')
    course(.183,4.452,.162,'pale')
    course(7.424,4.567,-.585 if not j else -.27,'pale' if j else 'face')
    for z in (4.602,8.243,11.891):
        course(.202,z,.105 if j else .267,'cream')
        course(.057,z-.039,.088 if j else .234,'ash')
    course(.831,11.99,-.236,'pale' if j else 'buff','roof')
    course(.112,12.796,-.167,'light','pale')
    for i,(b,w) in enumerate(edges(f,g)):
        if w<.9:continue
        it=max(1,round(w/3.48))
        if w<2.4 and i%2:it=0
        for k in range(it):
            x=w*((k+.055)/it-.5)
            f.post(b,x,.202,.166,-.035,4.259,'cream',12,solid=True)
            f.post(b,x,.202,.221,-.024,.427,'ash',12)
            f.post(b,x,.202,.255,3.845,.307,'pale',12)
        n=max(1,round(w/2.863));l=w/n
        for a,z in enumerate((4.813,8.458)):
            for k in range(n):
                x=(k+.5-n*.5)*l
                f.panes(b,x,.241 if j else .549,z+.24 if not j else z+.635,
                        min(l-.35,1.482),2.365 if not j else 1.781,'wood','reveal' if (i+a+k)%3 else 'dark',2)
                if not j:
                    B(b,x,.473,min(l-.212,1.334),.094,z+2.804,.247,'reveal')
            if not j:
                B(b,0,-.133,w+.128,.057,z+.981,.069,'date')
                B(b,0,-.133,w+.128,.054,z+.201,.062,'coal')
                for k in range(round(w/.224)):
                    u=w*(k/round(w/.224)-.5)
                    B(b,u,-.135,.038,.051,z-.021,1.043,'coal')
            else:
                B(b,0,.027,w+.106,.193,z-.07,.772,'cream')
                B(b,0,.006,w+.088,.211,z+.689,.074,'pale')
                B(b,w*.5-.096,.128,.276,.462,z-.081,3.666,'pale')
    b=f.bay(sh.Point(g.representative_point()).coords[0])
    B(b,0,0,3.343,3.934,12.821,1.621,'pale')
    B(b,0,0,3.643,4.237,14.408,.141,'cream')

