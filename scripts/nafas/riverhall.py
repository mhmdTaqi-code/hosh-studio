"""Close the thin sheet slabs at the four pavilions on the river square."""
import numpy as np
import shapely as sh

def ground(model,Bay):
    def tint(rgb):
        c=[0,*rgb]
        if c not in model.palette:model.palette.append(c)
        return model.palette.index(c)
    face=tint([217,206,186])
    cut=tint([175,160,137])
    stone=tint([232,224,209])
    def wall(a,b,z,h,m):
        model.added.append([m,*a,z,*b,z,*b,h])
        model.added.append([m,*a,z,*b,h,*a,h])
    # The arched curtain walls end 254 mm short of the perpendicular
    # shopfront. Close both vertical returns, including the step in the
    # green roof. The underside is plaster; only the exposed top is turf.
    for x,y,j,h in [(162.001,-52.931,-1,5.815),(278.762,-63.457,1,6.011)]:
        side=Bay(model,x,y,1,-.0698)
        side.slab(j*.044,.069,.448,.734,-.09,h+.085,4)
        side.slab(j*.044,.069,.486,.781,.064,.279,cut)
        side.slab(j*.044,.069,.471,.765,h-.178,.182,4)
        side.slab(j*.044,.069,.48,.776,h-.217,.04,cut)
    # Frame the full-height glazing on the two river shops. Match the
    # measured jamb spacing, which differs between the two sides.
    for x,y,count,pitch,spring,radius in [(161.748,-52.913,12,2.619,4.489,1.022),(279.016,-63.475,10,2.585,4.683,1.008)]:
        b=Bay(model,x,y,.06998,1)
        sign=-1 if x>200 else 1
        for n in range(count):
            u=-(n+.5)*pitch
            b.slab(u,-sign*.023,.043,.106,.244,spring+radius-.243,model.bronze)
            for val in (2.669,spring):
                b.slab(u,-sign*.025,2*radius+.014,.096,val-.023,.046,model.bronze)
    grass=model.edit(832156)
    v=grass[:,1:].reshape(-1,3,3)
    grass[(np.ptp(v[:,:,2],axis=1)>.48)&(v[:,:,2].min(1)>3.86)&(v[:,:,2].max(1)<6.04),0]=4
    # Replace the exported still water with the animated surface only.
    cap=model.edit(845738)
    model.changes[845738]=cap[cap[:,0]!=257]
    # The base of the glass lobby used to be a suspended 150 mm sheet.
    # The actual mullion feet and the large room behind are at +0.298 m.
    # Bring the walking level to these and finish the apron to grade.
    f=model.edit(832146)[:,1:].reshape(-1,3,3)
    z=f[:,:,2]
    z[np.abs(z-.2978)<.0002]=-.147
    z[np.abs(z-.4477)<.0002]=.2978
    # The other wings are zero thickness, even on their outer edges.
    # Extract the entire perimeter per datum, dissolving internal seams.
    # Close the street edge and beds, preserving the splayed corners.
    for h in (.0203,.2448,.2978):
        aa=[]
        for i in (832140,832142):
            g=model.edit(i)[:,1:].reshape(-1,3,3)
            patches=g[(np.abs(g[:,:,2]-h)<.00025).all(axis=1)]
            aa.extend(sh.polygons(patches[:,:,:2]))
        if h>.29:
            # Surveyed front wall is 1.64 m outside the floor centreline.
            a=(188.41,-117.957);b=(244.68,-120.15)
            d=(188.333,-119.864)
            c=(244.59,-122.021)
            for t in [(a,d,c),(a,c,b)]:
                model.added.append([219,*np.ravel([(*p,.293) for p in t])])
            aa.append(sh.Polygon([a,b,c,d]))
        shapes=sh.union_all(aa,grid_size=.001)
        for shape in sh.get_parts(shapes):
            if shape.area<.1:continue
            for a,b in zip(shape.exterior.coords,list(shape.exterior.coords)[1:]):
                wall(a,b,-.191,min(h,.062),cut)
                if h>.063:
                    wall(a,b,.062,h-.046,face)
                    wall(a,b,h-.046,h,stone)
    # Under each public entrance place a full-width tread and marked nose.
    for x,y,dx,dy in [(169,-53.42,1,-.069),(267,-62.64,1,-.069)]:
        b=Bay(model,x,y,dx,dy)
        b.slab(0,.477,3.46,.653,-.143,.252,face)
        b.slab(0,.786,3.461,.048,.109,.006,cut)
        b.slab(0,.183,3.44,.303,.102,.136,stone)

    # Pair of aligned, walk-through doors to the central foyer. The inner
    # skin of the vestibule is a second pane 26 cm from the main façade.
    for x,y,depth in [(221.04,-126.513,.626),(221.0,-120.981,.905)]:
        entry=Bay(model,x,y,1,-.0382)
        # Set each header to the underside of its own beam, including
        # the small reveal. Do not cut into the structural lintels.
        head=2.746 if y<-124 else 2.806
        entry.remove((832144,832145),2.73,depth,.27,head)
        entry.frame(2.73,depth-.031,.298,head-.298-.023)
        entry.slab(0,0,2.757,depth,.293,.01,cut)
    stair=Bay(model,220.96,-128.668,1,-.038153)
    stair.slab(0,-.206,19.493,.433,-.148,.282,face)
    stair.slab(0,-.387,19.493,.055,.134,.006,cut)
    stair.slab(0,-.016,19.49,.058,.131,.166,stone)
    for u in (-8.08,8.08):
        stair.slab(u,-.915,.077,1.792,-.048,.041,cut)
    for u in (-1.27,1.27):
        stair.slab(u,.905,.04,1.776,.297,.005,cut)
    # The raised glass is supported continuously between adjacent mullions.
    bank=Bay(model,217.52,-120.73,1,-.0384)
    for u,w in ((-12.484,29.69),(15.946,22.09)):
        bank.slab(u,0,w,.143,.286,.096,face)


    # A covered cross route behind the two planted courts. The storefront
    # and the structural skin do not share an axis in this drawing.
    for x,y,dx,dy,d in [(218.44,-77.441,1,-.038,1.27),
                         (189.877,-98.36,.054,1,3.1),
                         (245.123,-99.78,.054,1,3.14)]:
        b=Bay(model,x,y,dx,dy)
        b.remove((832140,832144,832145,832143),3.16,d,.306,3.26)
        b.slab(0,0,3.246,d+.15,.257,.048,stone)
        for s in (-1,1):
            b.slab(s*1.58,0,.118,d,.296,2.994,face)
            b.slab(s*1.58,0,.057,d+.051,.296,2.977,model.bronze)
        b.slab(0,0,3.29,d,3.247,.173,face)
        if dx==1:
            # The street wall leans 0.94 m over this storey. Cut its full
            # depth to the head, including the transom, and fit a straight
            # sliding panel on the centre line of the reveal.
            b.frame(2.998,.208,.305,2.933)
            b.slab(0,1.452,3.33,1.545,.211,.095,stone)
            b.slab(0,2.432,3.33,.461,-.11,.245,face)
            b.slab(0,2.605,3.4,.038,.134,.01,cut)
            b.slab(0,2.16,3.33,.143,-.104,.33,cut)
    fit(model,Bay,face,stone,tint)
    import terrace
    terrace.connect(model,Bay)

def fit(model,Bay,face,stone,tint):
    """Plate 05, two pairs of river shops either side of the central walk."""
    u=Bay(model,218.5,-97.83,1,-.0382)
    def at(x,y):
        return (u.origin+[x,y,0]@u.axes)[:2]
    dark=tint([53,62,61]);wood=tint([123,78,51])
    green=tint([119,145,76])
    def lite(x,y,w,a,b):
        # A single pane per bay so absorption is consistent at corners.
        p=[[*at(*q),h] for q,h in (((x,y),a),(w,a),(w,b),((x,y),b))]
        for i,j,k in ((0,1,2),(0,2,3)):
            model.added.append([45,*p[i],*p[j],*p[k]])
    for s in (-1,1):
        x=18.6*s
        u.slab(x,0,9.86,19.62,.298,.017,face)
        u.slab(x,0,10.19,20.01,3.81,.242,stone)
        u.slab(x,0,10.13,19.95,3.64,.174,wood)
        u.slab(13.70*s,0,.27,19.61,.303,3.365,stone)
        u.slab(x,0,9.79,.18,.313,3.344,stone)
        for j in (-1,1):
            y=j*4.92
            for k in (-1,1):
                outer=s*23.46
                t=y+3.02*k
                lite(outer,t-1.87,(outer,t+1.87),.419,3.615)
                for l in (-1,0,1):
                    u.slab(outer,t+l*1.854,.116,.065,.314,3.341,dark)
                u.slab(outer,t,.152,3.734,.312,.138,dark)
                u.slab(outer,t,.065,3.734,2.973,.064,dark)
            a=Bay(model,*at(s*23.46,y),*u.axes[1,:2])
            a.frame(2.227,.166,.313,2.685)
            lite(outer,y-1.12,(outer,y+1.12),3.003,3.612)
            for k in range(4):
                c=14.98+2.407*k
                lite(s*(c-1.2035),9.745*j,(s*(c+1.2035),9.745*j),.425,3.642)
                u.slab(s*(c+1.2035),9.745*j,.067,.134,.313,3.351,dark)
            u.slab(x,9.745*j,9.78,.152,.314,.135,dark)
            u.slab(x,9.745*j,9.78,.067,2.975,.06,dark)
            u.slab(x,9.77*j,10,.264,3.271,.37,wood)
            u.slab(x,9.91*j,10,.031,3.324,.025,model.brass)

        # Six trees per court. Leave two staggered vestibules on the
        # short sides and open up the full central passage between them.
        u.slab(9.856*s,0,7.36,19.40,.296,.034,green)
        u.slab(4.405*s,-4.16*s,3.48,11.08,.296,.034,green)
        for a,b,v in [(6.19,5.56*s,8.35),(2.66,-4.16*s,11.17)]:
            u.slab(a*s,b,.172,v,.29,.048,stone)
            u.slab(a*s,b,.103,v,.338,.009,wood)
        for j in [-1,1]:
            t=9.85 if j==s else 4.38
            u.slab(t*s,j*9.713,7.13 if j==s else 3.82,.135,.29,.057,stone)
        u.slab(9.64*s,-s*9.713,7.674,.135,.29,.057,stone)
        for k,(a,b) in enumerate(((11.24,7.47),(11.38,2.98),(11.19,-2.44),(11.29,-7.16),(5.19,-2.63),(5.42,-7.14))):
            model.trees.append([*(float(round(j,3)) for j in at(s*a,s*b)),
                                4.89+np.cos(k+s*.5)*.425,3.63+.415*np.sin(k+.4*s)])
        for v in (-13.85,13.85):
            u.slab(x,v,10.9,.112,.297,.006,face)

