"""Curved gallery on Al-Rashid. OSM ways 609026433 and 902544484.
Registration to the footprint of Revit masses 361031 and 827527.
Column spacing, setbacks and step levels estimated from Muhammad625's
September 2020 photograph at Wikimedia Commons. No surveyed interiors.
"""
from math import pi,cos,sin
import shapely as sh
import numpy as np
from market import pad
from murjan import edges

def build(f):
    b=f.bay((186.47,56.84),-.295)
    B=f.box
    # Keep the built rear edge, which is deeper and slightly asymmetric.
    back=[(-25.2,6.7),(-26,1.3),(-25.3,-4.6),(-23.9,-10.4),
          (-21.3,-16.4),(-18.1,-20.7),(-15.4,-23.2),(-9.9,-26.7),
          (-5.8,-28.2),(-1.4,-28.9),(3,-28.6),(7.6,-27.5),(12.6,-25.4),
          (15.7,-23.5),(19.7,-19.8),(22.9,-15.4),(24.6,-11.9),
          (26.4,-5.9),(26.9,-1.8),(26.6,4.4),(26.2,6.7)]
    def XY(p):return f.xy(b,*p)
    def arc(r,n=14):
        return [(r+.32,6.7),(r+.32,2.41)]+[(.32+r*cos(a),-1.88-r*sin(a))
              for a in np.linspace(0,pi,n+1)]+[(.32-r,2.41),(.32-r,6.7)]
    def block(r):return sh.Polygon(list(map(XY,back+arc(r))))
    def slab(g,z,h,key,up='roof'):pad(f.m,g,z+h,f[up],z,f[key])
    # One set of bearing walls behind the two-storey loggia. An open
    # arcade under a continuous, fully modelled soffit and a thin parapet.
    hall=block(18.85)
    f.solid_poly(hall,-.128,8.662,'face')
    shade=block(16.119).buffer(.118,join_style=2)
    slab(shade,8.216,.382,'cream','pale')
    slab(shade.buffer(-.059,join_style=2),8.581,.621,'face')
    slab(shade.buffer(.068,join_style=2),9.192,.092,'cream','light')
    perimeter=shade.exterior.buffer(.112,join_style=2)
    slab(perimeter,9.279,.389,'light','cream')
    slab(perimeter.buffer(.024),9.651,.078,'cream','pale')
    floor=block(15.72).difference(hall)
    f.paving(floor.buffer(.095,join_style=2),.092,'tile')
    for i,(p,q) in enumerate(zip(arc(18.85),arc(18.85)[1:])):
        a,w=f.span(XY(p),XY(q))
        B(a,0,-.044,w+.014,.102,.069,.503,'ash')
        B(a,0,-.101,w-.084,.224,3.135,.757,'gold')
        B(a,0,-.117,w+.048,.148,3.884,.219,'tan')
        B(a,0,-.125,w+.069,.247,4.088,.129,'pale')
        B(a,0,-.097,w+.079,.188,6.25,.177,'tan')
        B(a,0,-.014,w-.056,.069,6.406,1.824,'buff')
        B(a,-w/2,.017,.318,.429,4.181,4.054,'umber')
        f.panes(a,0,-.121,.16,w-.517,2.643,'metal','dark' if i%4 else 'reveal',4)
        f.arch(a,0,-.173,w-.18,.134,2.424,.84,3.444,'gold',.127,'tan',0,12)
        f.panes(a,0,-.066,4.33,w-.68,1.797,'wood',['pane','reveal','dark'][i%3],4)
        f.event('rashidname',a,0,-.252,3.597,w-.386,.461,5+i)
        for j in range(5):B(a,0,-.078,w-.228,.044,6.638+j*.315,.039,'tan')
    for p in arc(16.66):
        u,v=p
        f.post(b,u,v,.244,.029,7.827,'cream',14,.192,True)
        for z,r,h,key in [(.061,.341,.346,'ash'),(.397,.318,.14,'pale'),
              (.519,.277,.093,'cream'),(7.529,.247,.117,'lime'),
              (7.661,.309,.193,'cream'),(7.857,.398,.146,'light'),
              (7.988,.457,.108,'cream')]:
            f.post(b,u,v,r,z,h,key,14)
        B(b,u,v,.836,.836,8.076,.168,'cream')
    for i,(a,w) in enumerate(edges(f,hall)):
        if i>=len(back)+1:continue
        n=max(1,round(w/3.7))
        for k in range(n):
            u=w*((k+.5)/n-.5)
            for z in (1.212,5.118):
                f.panes(a,u,-.058,z,min(1.531,w/n-.46),1.73,'wood','dark',2)
        B(a,0,-.02,w+.085,.197,4.01,.181,'light')
    # The centrelines of the podium and radial planting follow the square.
    courtyard=sh.Polygon(list(map(XY,arc(18.69))))
    f.paving(courtyard.difference(floor.buffer(.10,join_style=2)),.057,'tile')
    f.paving(sh.Polygon(list(map(XY,[(-16.1,6.695),(16.714,6.695),(16.714,8.03),(-16.1,8.03)]))),.057,'tile')
    # Palm beds are separated from the gallery by a continuous walking lane.
    for p in [(-11.53,2.66),(10.217,3.202),(-10.451,-6.34),
              (9.687,-3.607),(-2.747,-10.736),(7.98,-10.835)]:
        u,v=p
        bed=sh.Point(XY(p)).buffer(2.261,quad_segs=10)
        f.paving(bed,.137,'grass',.038,True)
        slab(bed.exterior.buffer(.081),.065,.123,'ash','pale')
        # Clipped hedges on this bed are instanced by qasim.js.
    for i,(w,d) in enumerate([(7.674,8.544),(7.062,7.964),(6.424,7.379)]):
        f.paving(sh.Polygon(f.rect(b,0,.357,w,d)),.201+i*.15,'cream',.048+i*.15)
    B(b,0,0,3.284,2.931,.49,.297,'ash',True)
    B(b,0,0,3.514,3.114,.766,.907,'cream')
    B(b,0,0,2.452,2.175,1.671,.949,'shade')
    B(b,0,0,1.411,1.453,2.605,1.926,'pale')
    B(b,0,0,1.553,1.541,4.521,.204,'metal')
    for s in (-1,1):
        f.solid.append(f.rect(b,s*6.84,6.315,9.71,.12))
        for i in range(2):
            B(b,s*2.639,-1.62+i*2.88,.666,2.372,.824,.128,'light',True)
            for k in (-1,1):B(b,s*2.639,-1.62+i*2.88+.857*k,.574,.158,.48,.362,'ash')

