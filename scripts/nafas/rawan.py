"""A shaded sitting court between the two measured rows of market trees."""
from math import pi,cos,sin
import shapely as sh
from market import pad

def garden(f,pools):
    x,y=-196.88,110.1
    m=f.m
    b=f.bay((x,y),-.046)
    def disk(r,n=64):
        return sh.Polygon([f.xy(b,r*cos(i*2*pi/n),r*sin(i*2*pi/n)) for i in range(n)])
    def quad(x,y,w,h):return sh.Polygon(f.rect(b,x,y,w,h))
    def finish(r0,r1,z,key):
        pad(m,disk(r1).difference(disk(r0)),z,f[key])
    # Two through paths. Both ends meet the real paving between the stems,
    # leaving the lawns and the low inlaid borders on the survey.
    surround=disk(5.265)
    plazas=sh.union_all([quad(0,0,1.97,24.72),quad(-.66,-2.79,21.78,1.84),surround])
    wet=disk(2.318)
    band=plazas.difference(wet)
    pad(m,band,.107,f['cream'],.059,f['edge'])
    pad(m,plazas.difference(plazas.buffer(-.114,join_style=2)),.114,f['light'])
    finish(2.515,2.72,.116,'oak')
    finish(2.72,3.045,.118,'pale')
    finish(3.045,3.109,.12,'jade')
    finish(4.992,5.068,.118,'jade')
    for j in range(32):
        a=j*pi/16
        k=sh.Polygon([f.xy(b,r*cos(a+v),r*sin(a+v))for r,v in [(2.742,0),(2.878,.079),(3.019,0),(2.878,-.079)]])
        pad(m,k,.127,f['jade']if j%2 else f['terra'])
    # An inlaid limestone rim, shallow enough to sit on. The waterline
    # and spray are parameterised by the same circle in springs.js.
    wet=disk(2.151)
    pad(m,wet,.154,f['jade'])
    pad(m,disk(2.418).difference(wet),.365,f['tile'],.061,f['ash'])
    pad(m,disk(2.457).difference(wet),.447,f['pale'],.356,f['light'])
    finish(2.285,2.305,.454,'brass')
    f.solid.append(list(disk(2.467,32).exterior.coords)[:-1])
    pools.append([x,y,4.316,4.316,0,.344,2])
    for a in [-3.008,-.128,.81,2.33]:
        u,v=4.657*cos(a),4.657*sin(a)
        bench(f,f.axes(b,u,v,a-pi*.5),2.22)

    for a in [-.852,-2.306,.31,2.821]:
        s=f.axes(b,5.036*cos(a),5.036*sin(a),a)
        f.post(s,0,0,.113,.112,.101,'zinc')
        f.post(s,0,0,.075,.21,.44,'metal')
        f.post(s,0,0,.062,.649,.114,'chalk')
        f.post(s,0,0,.084,.763,.025,'brass')

def bench(f,b,w):
    for side in [-1,1]:
        u=(w*.5-.276)*side
        f.box(b,u,0,.243,.573,.1,.364,'tile')
        f.box(b,u,0,.197,.544,.458,.072,'metal')
        f.box(b,u,.242,.055,.056,.499,.506,'metal')
        f.box(b,u,-.197,.041,.04,.518,.197,'metal')
        f.box(b,u,.006,.065,.475,.697,.035,'brass')
    for k in range(5):
        f.box(b,0,(k-2)*.099,w,.087,.526,.059,'oak'if k%3 else'wood')
    for j in range(3):
        f.box(b,0,.197,w,.051,.668+j*.117,.092,'oak')
    f.solid.append(f.rect(b,0,0,w,.58))
