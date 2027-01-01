"""Repairs are made on a copy of the survey, before meshing and navigation."""
import math
import shapely as sh
from market import tint,pad
from citylimits import heritage_envelope

def subfloor(model):
    # The room finishes are separate 20 mm panels. Give them one
    # continuous supporting slab, including corridors, sills and shafts.
    # This stays below all existing finishes and at basement level.
    footprint=heritage_envelope().buffer(-.09,join_style=2)
    pad(model,footprint,-3.056,4,-3.209)


def portal(model,Bay):
    # The north (street) door is an entirely different entrance. This one
    # is the walnut screen opening onto the fountain in the sunken court.
    b=Bay(model,368.493,-9.759,.989225,-.146404)
    b.remove((785611,785663),8.765,1.02,-3.26,4.62)
    b.remove((785636,785641),8.83,1.02,-3.26,13.79)
    timber=tint(model,[111,63,36]);walnut=tint(model,[136,79,43])
    bronze=tint(model,[157,112,63]);oak=tint(model,[161,98,54])
    # Access from the sunken courtyard is at basement level only.
    z,crown,h=-3.17,.652,3.161
    b.frame(3.108,.52,z,h)
    for k in (-1,1):
        b.slab(2.968*k,.17,2.85,.194,z-.031,crown-z+.031,timber)
        b.slab(2.968*k,-.176,2.85,.135,z-.031,crown-z+.031,timber)
        for u in (1.623,4.217):
            b.slab(u*k,-.194,.234,.221,z,crown-z,walnut)
            b.slab(u*k,-.32,.045,.047,z+.088,crown-z-.11,bronze)
        for alto in (.982,2.765):
            x=k*2.929;zm=z+alto
            for j in (-1,1):
                b.slab(x+j*1.132,-.266,.078,.111,zm-.815,1.63,oak)
                b.slab(x,-.266,2.331,.115,zm+j*.765-.043,.092,oak)
                b.slab(x+j*1.032,-.294,.025,.074,zm-.705,1.41,bronze)
                b.slab(x,-.294,2.087,.074,zm+j*.699-.011,.024,bronze)
            b.slab(x,-.238,2.18,.036,zm-.725,1.45,walnut)
            for j in range(-10,11):
                b.slab(x+j*.097,-.257,.013,.013,zm-.686,1.372,timber)
    b.slab(0,0,3.124,.424,z+h-.039,crown-(z+h)+.065,walnut)
    b.slab(0,-.239,3.211,.148,z+h,crown-(z+h),timber)
    b.slab(0,-.294,3.386,.168,z+h-.081,.167,oak)
    b.slab(0,-.164,8.78,.384,crown-.15,.168,walnut)
    b.slab(0,-.361,8.773,.054,crown-.087,.054,bronze)
    for j in range(-7,8):
        b.slab(.195*j,-.336,.061,.071,z+h+.084,crown-.19-z-h,oak)
    b.slab(0,0,3.269,.794,-3.244,.076,model.limestone)
    # Each stave is continuous to the archivolt. No colour boundary at
    # the first floor or exposed section of floor through the ribs.
    pitch=8.768/63
    for k in range(-31,32):
        u=k*pitch
        top=9.6+math.sqrt(max(0,4.422**2-u*u))
        b.slab(u,.097,pitch+.001,.28,.648,top-.648,timber)
        b.slab(u,-.081,pitch-.021,.124,.658,top-.658,walnut)
        b.slab(u,.246,pitch-.027,.046,.652,top-.652,walnut)
    for k in (-1,1):
        b.slab(4.286*k,-.11,.176,.146,.638,9.04,walnut)
        b.slab(4.223*k,-.183,.029,.023,.696,8.948,bronze)
    b.slab(0,-.194,8.775,.312,.63,.152,walnut)
    b.slab(0,-.358,8.756,.026,.698,.03,bronze)
    b.slab(0,.25,8.763,.095,.785,.191,walnut)
    b.slab(0,.948,8.765,1.943,.588,.212,model.limestone)

def reading(model,Bay):
    # There are two pairs of doors on the two sides of the east reading
    # room corridor, plus the service rooms. Make the thresholds usable.
    for x,y,w in [(391.42,-30.75,1.12),(396.46,-16.09,1.16),(407.59,-17.73,1.13),
                  (412.6,-33.74,1.16),(396.93,-28.4,1.36),(397.3,-25.09,1.36),
                  (404.27,-29.49,1.36),(404.59,-26.17,1.36),(409.91,-12.95,1.98)]:
        b=Bay(model,x,y,1,-.148) if x!=409.91 else Bay(model,x,y,.148,1)
        b.remove((785489,785491,785493,785495,785504,785506),w+.035,.67,-3.063,-.806)
        b.frame(w,.33,-3.04,2.22)
        b.slab(0,0,w,.54,-3.109,.074,model.limestone)
        for u in [-1,1]:
            b.slab(u*(w/2+.048),0,.108,.277,-3.048,2.316,model.bronze)
        b.slab(0,0,w+.206,.278,-.82,.085,model.bronze)
    # The three planted exhibit canopies in the basement were poking
    # through the library floor above. Keep them within the clear height.
    cover=model.edit(785609)
    cover[:,3::3]=-.15+(cover[:,3::3]+.15)*.65

