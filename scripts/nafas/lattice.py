"""Fair the Revit khatam roof, preserving its original XY star pattern.
The roof generator sampled different heights on opposite sides of the
same seam where contours step over roofs. Use one elevation field, fit both
faces of each rail, then move the pier heads to their actual bearing levels.
"""
import numpy as np
from survey import E, L, folder, geo
X0=-552
Y0=-208
rows,cols=848,2208
# Garage is deliberately above the pedestrian canopy and independent.
pieces=[835830,835831,835832,835834,835835,835836,835898,835999,836000]
def elevations():
    # A half metre grid with an upper slope constraint creates smooth
    # transitions over the roof edges without changing the star modules.
    a=np.zeros((rows,cols),'f4')
    for i in pieces:
        p,_=geo(i)
        p=p.reshape(-1,3)
        x=np.rint((p[:,0]-X0)*2).astype('i4')
        y=np.rint((p[:,1]-Y0)*2).astype('i4')
        np.maximum.at(a,(y,x),p[:,2])
    # Approximate a cone envelope. The paired diagonal update rules out
    # corner creases while constraining the local grade.
    raw=a.copy()
    for iteration in range(90):
        b=a.copy()
        for yr,xr,yt,xt,cost in [
            (slice(None),slice(1,None),slice(None),slice(None,-1),.155),
            (slice(1,None),slice(None),slice(None,-1),slice(None),.155),
            (slice(1,None),slice(1,None),slice(None,-1),slice(None,-1),.217),
            (slice(1,None),slice(None,-1),slice(None,-1),slice(1,None),.217)]:
            np.maximum(b[yr,xr],a[yt,xt]-cost,out=b[yr,xr])
            np.maximum(b[yt,xt],a[yr,xr]-cost,out=b[yt,xt])
        a=b
        if iteration>36 and iteration%8==0 and not (a[raw>0]-raw[raw>0]>.03).any():break
    for k in range(6):
        for axis in (0,1):
            a=(np.roll(a,1,axis)+2*a+np.roll(a,-1,axis))*.25
    a+=.164 # headroom to absorb the interpolation roundoff and smoothing.
    return a

def height(a,x,y):
    u=(x-X0)*2;v=(y-Y0)*2
    i=np.floor(u).astype('i4');j=np.floor(v).astype('i4')
    dx=u-i;dy=v-j
    return (1-dy)*((1-dx)*a[j,i]+dx*a[j,i+1])+dy*((1-dx)*a[j+1,i]+dx*a[j+1,i+1])

def fit(fi,m,i,field):
    if i in pieces:
        for mat,t,offset in [(835829,165,0),(835837,115,.035)]:
            mask=m==mat
            p=fi[mask].reshape(-1,3)
            if len(p)==0:continue
            # Paired upper/lower nodes share XY and differ by the exact
            # Revit rail thickness, including the corner cutback geometry.
            code=np.rint((p[:,0]-X0)*2000).astype('int64')
            code=(code*1000000+np.rint((p[:,1]-Y0)*2000).astype('int64'))*30000+np.rint(p[:,2]*1000).astype('int64')
            uniq,first,inv=np.unique(code,return_index=True,return_inverse=True)
            z=height(field,p[first,0],p[first,1])-offset
            base=np.searchsorted(uniq,uniq+t-1)
            lower=np.abs(uniq[np.minimum(len(uniq)-1,base)]-uniq-t)<=1
            z[lower]-=t*.001
            p[:,2]=z[inv]
            fi[mask]=p.reshape(-1,3,3)
    elif i>=837371 and i<=837637 and 'canopy pier' in E[i][4].lower():
        p=fi.reshape(-1,3)
        x,y,hi=p.max(0);u,v,lo=p.min(0)
        crown=height(field,(x+u)*.5,(y+v)*.5)
        if crown>3.2 and hi<20:
            dz=crown-hi-.052
            p[:,2]+=np.clip((p[:,2]-lo-.34)/max(.25,hi-lo-1.02),0,1)*dz
    return fi

def get_field(force=False):
    path=folder/'canopy-levels.npy'
    if force or not path.exists():np.save(path,elevations())
    return np.load(path)
if __name__=='__main__':
    field=get_field(True)
    print('roof height range',field.min(),field.max())


def fair_spans(old):
    """Fit the 9 screen groups on one common profile, in metres.

    At a 12 m support interval the previous 31% ramp could change elevation
    by 3.72 m and leave a notch where two modules shared a column. Use a low
    two-way camber, one coherent rise along the gate and gradated transitions.
    Preserve the much lower open river pergola and the west passage lintel.
    """
    from scipy.ndimage import gaussian_filter
    j,i=np.indices(old.shape,dtype='f4')
    x=i*.5+X0;y=j*.5+Y0
    # A single knot envelope means both sides of every mitre interpolate
    # at identical XY. Average only occupied samples (not empty grid cells).
    w=(old>3.19).astype('f4')
    z=gaussian_filter(w*np.clip(old,5.2,11.45),16)/np.maximum(.02,gaussian_filter(w,16))
    z=np.clip(6.1+.49*(z-5.15),6.1,9.42)
    def fade(x,a,b):
        t=np.clip((x-a)/(b-a),0,1)
        return t*t*(3-2*t)
    def mix(a,b,w):return a+(b-a)*w
    # Market run and tower court
    centre=7.45+.64*np.cos((x+190)*.045)+.44*np.cos((y+88)*.047)
    z=mix(z,centre,fade(x,-257,-224)*fade(x,-71,-108)*fade(y,26,-27))
    # Colonnade over the river square. Edges share levels with the souq.
    z=mix(z,6.38+.42*np.cos((x+142)*.065),fade(y,-144,-175)*fade(x,-251,-204)*fade(x,-62,-104))
    # The centre of the span rises over the stepped lower courtyard.
    east=7.38+.81*np.cos((y+73)*.046)+.16*np.cos((x-350)*.036)
    z=mix(z,east,fade(x,243,280))
    # The timber gate at the western end returns to the diagonal lintel.
    d=np.hypot(x+364.1,y-58.03)
    z=mix(z,8.066,fade(d,24,9))
    return gaussian_filter(z,3.0).astype('f4')

