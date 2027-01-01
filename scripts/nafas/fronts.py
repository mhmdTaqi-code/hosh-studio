"""Commercial fenestration on the actual storefront survey, in metres."""
import numpy as np
from market import tint,pad
from loggia import parts

class Infill:
    def __init__(self,model,Bay):
        self.model=model; self.Bay=Bay
        self.wall=tint(model,[238,239,236])
        self.light=tint(model,[248,246,235])
        self.glass=tint(model,[96,143,150],6)
        self.reflect=tint(model,[122,156,160],6)
        self.vision=tint(model,[113,160,166],1)
        self.metal=tint(model,[64,71,64])
        self.brass=tint(model,[174,147,99])
        self.wood=tint(model,[139,91,55])
        self.trim=tint(model,[206,204,190])
        self.stone=tint(model,[213,204,186])

    def member(self,b,x,y,w,d,z,h,m):
        # Extrusions have returns on both sides. Opposing endcaps are
        # not generated where a joint is entirely concealed by the frame.
        b.slab(x,y,w,d,z,h,m,open_ends=False)

    def relative(self,b,u,v):
        return self.Bay(self.model,*(b.origin+u*b.axes[0]+v*b.axes[1])[:2],*b.axes[0,:2])

    def between(self,a,c):
        a=np.array(a);c=np.array(c)
        return self.Bay(self.model,*((a+c)/2),*(c-a)),np.linalg.norm(c-a)

    def casement(self,b,x,v,w,z,h,fill,div=2,embellish=True):
        if w<.13:return
        b.slab(x,v,w,.033,z,h,fill)
        for i in range(div+1):
            b.slab(x+w*(i/div-.5),v,.06 if i in (0,div) else .044,.099,z,h,self.metal)
        for y in (z+.033,z+h-.033,z+h*.763):
            b.slab(x,v,w,.105,y-.026,.052,self.metal)
        if embellish:
            b.slab(x,v-.014,w+.13,.294,z-.072,.076,self.trim)
            b.slab(x,v-.017,w+.17,.312,z+h-.01,.077,self.light)

    def upper(self,i):
        # Rawan panes were modelled as single, dark wood solids. Fit the
        # casing to each rotated pane. Do not paint over the limestone trim.
        body=self.model.edit(i)
        geo=body[:,1:].reshape(-1,3,3)
        cuts=[]
        for ix in parts(geo):
            pts=geo[ix].reshape(-1,3)
            z,top=pts[:,2].min(),pts[:,2].max()
            if top-z<.47:continue
            xy=pts[:,:2];p=xy.mean(0)
            v=np.linalg.eigh(np.cov((xy-p).T))[1][:,-1]
            b=self.Bay(self.model,*p,*v)
            q=(xy-p)@b.axes[:2,:2].T
            w,d=np.ptp(q,axis=0)
            if d>.065 or w>3.94 or w<.29:continue
            x,y=(q.min(0)+q.max(0))/2
            cuts.extend(ix)
            # The long stucco face is nominally 28 mm behind the glass.
            # Where the setback varies over one triangle it can shear
            # through the replacement pane. Form a true opening before
            # both are moved, stopping inside the measured frame rebate.
            self.relative(b,x,y).remove((785812,),w-.025,.174,z+.017,top-.017)
            self.casement(b,x,y,w,z,top-z,self.reflect if w<1.01 else self.glass,1 if w<.62 else (2 if w<1.61 else 3),False)
        self.model.changes[i]=np.delete(body,cuts,axis=0)

    def storefront(self,a,c,n,entry=-1,clear=True,clearid=(785808,785812),height=3.32):
        # +Y of the local frame points into the shop.
        b,length=self.between(a,c)
        cuts={
            -234.78:[.195,5.42,8.97,12.52,16.07,length-.195],
            -219.23:[.195,4.56,7.975,11.39,14.81,length-.195],
            -178.24:[.195,1.46,5.48,9.44,12.67,length-.195],
            -177.91:[.195,5.03,8.69,12.27,length-.195]
        }.get(a[0],np.linspace(.195,length-.195,n+1))
        n=len(cuts)-1;doorway=None
        if clear:
            b.remove(clearid,length-.36,.86,.006,height+.04)
        for j in range(n):
            pitch=cuts[j+1]-cuts[j]
            x=(cuts[j]+cuts[j+1]-length)*.5
            w=pitch-.34
            open_shop=j==entry
            # Recess the display to keep the arcade clear and readable.
            b.slab(x,0,pitch+.012,.25,2.905,height-2.841,self.wall)
            b.slab(x,-.16,pitch+.006,.134,2.932,.151,self.wood)
            b.slab(x,-.23,pitch+.008,.041,2.945,.034,self.brass)
            b.slab(x,-.11,pitch+.012,.193,3.146,.093,self.light)
            for s in (-1,1):
                b.slab(x+s*(pitch/2-.087),0,.181,.31,-.048,3.035,self.wall)
                b.slab(x+s*(pitch/2-.118),-.068,.084,.235,-.02,.28,self.trim)
            if open_shop:
                d=2.02
                center=self.relative(b,x,.02)
                doorway=center
                center.remove((785779,785780),d,.52,.034,.205)
                center.frame(d,.221,.028,2.44)
                center.slab(0,0,d+.17,1.14,-.08,.124,self.stone)
                self.casement(b,x,.022,w,2.42,.49,self.glass,4,False)
                for s in (-1,1):
                    side=.5*(w-d)
                    self.casement(b,x+s*(d+side)/2,.017,side,.03,2.413,self.vision,1,False)
            else:
                b.slab(x,0,w+.04,.288,-.052,.419,self.wall)
                self.casement(b,x,.04,w,.37,2.56,self.vision if entry>=0 else (self.glass if j%3 else self.reflect),max(2,round(w/1.14)),False)
                b.slab(x,-.006,w+.074,.35,.303,.074,self.trim)
                b.slab(x,-.028,w,.09,.392,.053,self.brass)
        for s in (-1,1):
            b.slab(s*(length/2-.198),0,.204,.28,-.04,height+.096,self.wall)
        return b,doorway

def market_fronts(model,Bay):
    infill=Infill(model,Bay)
    for i in (785742,785744,785736):
        infill.upper(i)
    # Ground-floor retail facing the two gardens on drawing 04.
    for a,c,n,entry in [
      ((-234.78,97.01),(-245.47,112.70),5,2),
      ((-219.23,75.75),(-229.74,90.66),4,1),
      ((-238.62,133.94),(-223.62,133.29),4,-1),
      ((-200.84,132.22),(-185.50,131.56),4,-1),
      ((-178.24,118.59),(-177.63,103.62),5,1),
      ((-177.68,93.45),(-177.97,87.23),2,-1),
      ((-177.91,87.15),(-163.11,86.48),4,-1),
      ((-158.95,86.28),(-150.08,85.87),2,-1),
      ((-186.02,87.68),(-219.65,63.73),8,-1),
      ((-179.58,75.05),(-177.56,26.91),11,-1),
      ((-177.48,26.85),(-160.95,34.01),4,-1),
      ((-160.89,34.16),(-173.65,74.75),10,-1),
      ((-215.00,49.67),(-215.85,58.24),2,-1),
      ((-239.56,52.22),(-241.94,71.42),5,-1),
      ((-242.08,46.10),(-215.11,49.55),7,-1),
      ((-223.59,133.46),(-221.99,150.18),4,-1),
      ((-249.46,152.96),(-250.33,134.72),4,-1),
      ((-248.43,105.67),(-246.32,82.17),6,-1),
      ((-245.44,112.75),(-248.39,105.88),2,-1),
      ((-246.18,82.15),(-234.88,96.9),4,-1),
      ((-232.92,85.62),(-223.89,72.49),4,-1),
      ((-185.27,131.63),(-185.20,137.19),2,-1),
      ((-182.83,139.42),(-174.89,139.05),2,-1),
      ((-178.15,118.63),(-167.84,118.16),3,-1)
    ]:
        b,doorway=infill.storefront(a,c,n,entry)
        if entry>=0:
            # The survey has two skins at the threshold and no floor trim.
            # Continue the paving inside to avoid a black line looking down.
            doorway.slab(0,.72,2.33,1.51,-.077,.105,infill.stone)
    # Trim boxes towards the rest of the arcade in the two open display bays.
    for x,y,u,v,t in [(-176.97,109.12,1,-.04,1.95),(-169.22,87.98,.046,1,1.78)]:
        b=Bay(model,x,y,u,v)
        b.slab(0,0,t,.104,.023,2.91,infill.trim)
        b.slab(0,0,t+.07,.125,.32,.067,infill.wood)

    # The source comprises several open solid shells with no intermediate
    # slabs. Fit the soffit to the measured perimeter above each occupied bay.
    import shapely as sh
    for poly in [
      [(-248.48,105.74),(-245.46,112.72),(-234.76,97.01),(-246.27,82.09)],
      [(-232.92,85.7),(-229.76,90.64),(-219.20,75.76),(-223.87,72.47)],
      [(-177.63,103.57),(-178.22,118.65),(-167.83,118.17),(-167.97,109.93)],
      [(-169.23,86.72),(-150.11,85.86),(-149.45,108.34),(-156.23,108.68),(-166.23,101.64),(-166.46,96.38),(-168.89,94.2)]
    ]:
        plate=sh.Polygon(poly).buffer(.014,join_style=2)
        pad(model,plate,3.628,infill.wall)
        pad(model,plate,3.782,infill.wall,3.627,infill.trim)
    # Protect the free ends of the web over the adjacent alleys.

