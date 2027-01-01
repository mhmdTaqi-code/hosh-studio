"""Open the heritage centre in the shared site mesh before packing the tour.

Run once per fresh export: python scripts/nafas/entries.py <merge directory>
Source coordinates are site metres. Sheet 02, grid H / 6-7 is the Al Rashid
door. The raised Revit wing sits at +0.80 and the annex at +0.00. The
fountain courts below them remain at -3.20, as in sheet 01.
"""
import json
from pathlib import Path
import sys

import numpy as np


def elements(root, size):
    path = root/'source-index.json'
    if path.exists():
        spans=json.loads(path.read_text())
        if max(b for a,b in spans.values()) == size:
            return {int(i):slice(a,b) for i,(a,b) in spans.items()}
    landmarks, _ = json.loads((root/'landmark.json').read_text(encoding='utf-8-sig'))
    river, _ = json.loads((root/'tigris.json').read_text(encoding='utf-8-sig'))
    alternate = {o['name']:o for o in river}
    offset = 0
    ranges = {}
    for o in landmarks:
        layer, name = o['c'][:2], o['name']
        if layer == '01' or (o['hide'] and layer != '08') or name.startswith('361050 '):
            continue
        count = (alternate[name] if layer == '08' else o)['t']
        if layer != '10':
            ranges[int(name.split()[0])] = slice(offset, offset + count)
        offset += count
    if size != offset:
        raise ValueError('Run after a fresh merge.py export, before packing.')
    return ranges


def difference(poly, bounds):
    """Subtract an oriented doorway prism. Keep original winding and surface."""
    saved = []
    for i, (lo, hi) in enumerate(bounds):
        for edge, sign in ((lo, 1), (hi, -1)):
            inside, outside = [], []
            a = poly[-1]
            da = (a[i] - edge) * sign
            for b in poly:
                db = (b[i] - edge) * sign
                if (db < 0) != (da < 0):
                    p = a + (b - a) * (da / (da - db))
                    inside.append(p)
                    outside.append(p)
                (inside if db >= 0 else outside).append(b)
                a, da = b, db
            if len(inside) < 3:
                return None
            for j in range(2, len(outside)):
                saved.append([outside[0], outside[j - 1], outside[j]])
            poly = inside
    return saved


class Survey:
    def __init__(self, root, records):
        self.records = records
        self.ids = elements(root, len(records))
        self.changes = {}
        self.added = []
        self.doors = []
        self.root = root
        self.palette, self.trees = json.loads((root/'nafas-palette.json').read_text())
        self.limestone = self.palette.index([0, 218, 203, 175])
        self.brass = self.palette.index([0, 177, 132, 83])
        self.bronze = self.palette.index([0, 82, 73, 61])

    def edit(self, eid):
        if eid not in self.changes:
            self.changes[eid] = self.records[self.ids[eid]].copy()
        return self.changes[eid]

    def assemble(self):
        out = []
        cursor = 0
        for eid in sorted(self.changes, key=lambda i:self.ids[i].start):
            section = self.ids[eid]
            out.extend((self.records[cursor:section.start], self.changes[eid]))
            cursor = section.stop
        out.extend((self.records[cursor:], np.array(self.added, dtype='<f4')))
        return np.concatenate(out)


class Bay:
    def __init__(self, model, x, y, dx, dy):
        self.model = model
        self.origin = np.array([x, y, 0.])
        a, b = np.array([dx, dy]) / np.hypot(dx, dy)
        self.axes = np.array([[a, b, 0.], [-b, a, 0.], [0., 0., 1.]])

    def remove(self, ids, width, depth, bottom, top):
        bounds = np.array([[-width/2, width/2], [-depth/2, depth/2], [bottom, top]])
        for eid in ids:
            f = self.model.edit(eid)
            p = (f[:, 1:].reshape(-1, 3, 3) - self.origin) @ self.axes.T
            sel = ((p.min(1) < bounds[:, 1]) & (p.max(1) > bounds[:, 0])).all(1)
            extras = []
            for index in np.flatnonzero(sel):
                keep = difference(p[index], bounds)
                if keep is None:
                    sel[index] = False
                    continue
                for triangle in keep:
                    a, b, c = triangle
                    if np.linalg.norm(np.cross(b - a, c - a)) < 1e-6:
                        continue
                    points = np.asarray(triangle) @ self.axes + self.origin
                    extras.append([f[index, 0], *points.ravel()])
            if sel.any():
                self.model.changes[eid] = np.concatenate((f[~sel], np.asarray(extras, dtype='<f4').reshape(-1, 10)))

    def slab(self, x, y, width, depth, z, height, mat, rise=0, open_ends=False, open_right=False):
        """Box section with optional change of elevation along its run."""
        pts = np.array([[x+sx*width/2, y+sy*depth/2, z+h*height+sy*rise/2]
                        for h in (0, 1) for sx, sy in ((-1,-1),(1,-1),(1,1),(-1,1))])
        p = pts @ self.axes + self.origin
        for a,b,c,d in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            if open_right and (a,b,c,d) == (1,2,6,5):
                continue
            if open_ends and (a,b,c,d) in ((0,1,5,4),(2,3,7,6)):
                continue
            for tri in ([a,b,c], [a,c,d]):
                self.model.added.append([mat, *p[tri].ravel()])

    def frame(self, opening, thick, z, height):
        self.model.doors.append([round(float(v),4) for v in (*self.origin[:2],*self.axes[0,:2],z,opening,height,thick)])
        for x in (-opening/2, opening/2):
            self.slab(x, 0, .085, thick, z, height, self.model.bronze)
            self.slab(x, thick/2+.005, .024, .012, z, height, self.model.brass)
        self.slab(0, 0, opening+.085, thick, z+height-.04, .085, self.model.bronze)

    def approach(self):
        # Al Rashid has a shallow pavement here. Turn the ramp along the
        # frontage and fit the steps entirely between the sill and the kerb.
        stone = self.model.limestone
        self.slab(0, .29, 3.6, 1.98, .612, .20, stone, open_ends=True, open_right=True)
        # A thin landing over the seam where road and pavement meet.
        self.slab(12.1,1.36,1.65,2.05,-.084,.163,stone)
        # Low nosings are separate from the supporting lip. Splitting the
        # risers keeps the capsule's edge test from classing them as walls.
        for i in range(5):
            for j in range(2):
                self.slab(0,1.28+.25*(i+.5),3.6,.25,.812-.14*(i+1)-.07*(j+1),.07,stone)
        for i in range(12):
            x = 1.8 + (i+.5)*.8
            pos = np.array([x, 1.20, 0.]) @ self.axes + self.origin
            ramp = Bay(self.model, pos[0], pos[1], *(-self.axes[1,:2]))
            fall = -.741/12
            z = .812 + fall*(i+.5)
            ramp.slab(0, 0, 1.70, .8, z-.16, .16, stone, fall, open_ends=True)
            ramp.slab(0, 0, 1.681, .8, -.083, z-.076+fall*.5, stone)
            for side in (-.80,.80):
                ramp.slab(side, 0, .09, .8, z-.01, .10, stone, fall)
                ramp.slab(side, 0, .045, .8, z+.92, .05, self.model.brass, fall)
                if i%2 == 0:
                    ramp.slab(side, -.39, .045, .045, z, .97, self.model.bronze)
        for side in (-.80,.80):
            ramp.slab(side,.39,.045,.045,.07,.93,self.model.bronze)


def open_rooms(model):
    # Wall axes measured on the model, door positions from the cultural
    # centre sheets. The lower finishes sit 16 cm above the basement datum.
    # The split-level walls have contiguous faces across the intended routes.
    doors = [
        # (bay centre, horizontal direction, sill, clear width, source faces)
        (350.98,-19.50, .148,1, .8,1.54,(785506,)),  # weaving studio
        (396.91,-4.00, .148,1, .8,1.90,(785506,)),  # book and gift shop
        (353.49,-2.50, .155,1, 4.8,1.86,(785506,)),  # lecture hall
        (353.,-6.41, 1,-.148, 8.8,1.68,(785504,)),  # pottery
        (351.,9.814, 1,-.148, 8.8,1.68,(785504,)),  # media wing
        (379.62,-2., .148,1, 12.8,1.86,(785504,)),  # cinema and garden
        (400.02,-4.50, .139,1, 16.8,1.68,(785504,785610,785611,785659,785671)),  # salon
        (410.03,-4.83, .136,1, 20.8,1.92,(785504,785610,785611,785659,785671)),  # panorama
        (348.,-5.81, 1,-.148, -3.04,1.90,(785489,785495,785506)),  # restaurant
        (394.78,-18.20, .148,1, -3.04,1.68,(785506,)),  # reading room
    ]
    for x,y,dx,dy,z,width,ids in doors:
        door = Bay(model,x,y,dx,dy)
        door.remove(ids, width, 1.2 if z>15 else .68, z-.006, z+2.28)
        door.frame(width,.38,z,2.28)
        if z < 0 or z>15:
            # Basement finishes stop on opposite sides of each partition.
            door.slab(0,0,width,1.25 if z>15 else .58,z-.065,.075,model.limestone)


def update(root, records):
    model = Survey(root, records)
    import boulevard
    rashid = boulevard.museum_front(model,Bay)
    if 785610 in model.ids:
        import casements
        casements.fit(model,Bay)
        import vaults
        vaults.fit(model,Bay)
    # An exported window infill and a street-level door overlap the raised
    # slab. Retain the surrounding façade, opening only the original bay.
    rashid.remove((785491,785493,785504,785610,785611,785653,785656),2.38,1.12,-.10,3.52)
    rashid.frame(2.38,.50,.8,2.72)
    rashid.approach()
    # At each leaf centre in 785491, the room partition continues straight
    # through the door. Leave the basement untouched. Allow some clearance
    # on singles for 25 cm collision raster erosion.
    singles = [
        (348.33,5.57), (358.24,4.10), (347.90,-28.81),
        (346.11,-2.01), (345.08,-8.99), (343.93,-16.78),
        (393.18,-30.16), (394.02,-24.22),
        (408.85,-32.92), (409.57,-28.02), (410.77,-19.90)]
    doubles = [(401.09,-30.07),(402.09,-19.99),
               (396.74,-24.30),(406.94,-25.87)]
    for i, (x,y) in enumerate(singles+doubles):
        along = (1,-.148) if i in (0,1,2,11,12) else (.148,1)
        width = 1.34 if i < len(singles) else 2.
        if i == 0:
            Bay(model,347.88,5.64,1,-.148).remove((785491,785493),1.39,.72,.796,3.031)
        door = Bay(model, x, y, *along)
        door.remove((785491,785493,785504,785506), width, .68, .796, 2.945)
        door.frame(width,.40,.8,2.145)
    # Narrow service door next to the shop return.
    Bay(model,404.16,-10.25,1,-.148).remove((785491,785506),.83,.52,.796,2.945)
    for x in (400.39,406.25):
        # Revit placed the annex café door leaves over uncut wall polygons.
        door = Bay(model, x, -94.12, 1, 0)
        door.remove((785491,785493,785504),1.61,.5,-.05,2.14)
        door.frame(1.61,.30,0,2.14)
    # Court hotel. Keep the Revit spring line and arch, opening just
    # the infill of the second street-facing bay.
    hotel = Bay(model,-442.39,162.825,0,1)
    hotel.remove((768321,769229),2.04,1.22,.008,2.46)
    hotel.frame(2.04,.21,.012,2.448)
    # The shop and the river pavilions are sheet glass / screen pairs.
    # Their axes follow each actual splayed façade, not the world grid.
    frontages = [
        (-161.,86.39, 1,-.046, .00, (785808,785812,785780)),  # souq
        (169.,-53.42, 1,-.069, .24, (832140,832143,832144)),  # department store
        (242.87,-129., .541,1, .24, (832143,832144)),       # craft pavilion
        (267.,-62.64, 1,-.069, .24, (832140,832143,832144)),      # café
    ]
    for x,y,dx,dy,floor,els in frontages:
        entry = Bay(model,x,y,dx,dy)
        # The store's soffit is set down 15 cm below the other bays.
        height = 2.49 if x==169 else 2.66
        entry.remove(els,2.44,.58,floor+.009,floor+height+.024)
        entry.slab(0,0,2.45,.64,floor-.102,.105,model.limestone)
        entry.frame(2.44,.21,floor,height)
    open_rooms(model)
    if (root/'source-index.json').exists():
        import market
        market.regrade(model,Bay)
        import fronts
        fronts.market_fronts(model,Bay)
        import courtyard
        courtyard.restore(model,Bay)
        import riverhall
        riverhall.ground(model,Bay)
        import loggia
        loggia.restore(model,Bay)
        import gallery
        gallery.finish(model,Bay)
        from repairs import portal,subfloor,reading
        portal(model,Bay)
        subfloor(model)
        reading(model,Bay)
        from passages import finish,export
        cores=finish(model)
        # Photos resolve a second storey above Al Rashid's shop galleries.
        # Only simple context extrusions with an estimated top are adjusted.
        tops=root/'street-heights.json'
        if tops.exists():
            for item,h in json.loads(tops.read_text()).items():
                eid=int(item)
                if eid not in model.ids or not 812000<=eid<830000:
                    continue
                mass=model.edit(eid)
                zz=mass[:,3::3]
                if not zz.size or np.max(zz)>=6.75 or len(np.unique(zz.round(2)))!=2:
                    continue
                if all(model.palette[int(i)][0]==3 for i in np.unique(mass[:,0])):
                    zz[zz>1.9]=h
        # Revit has two solid blue cylinders and three +350 mm green boxes.
        # They are detailed separately at the same coordinates in springs.js.
        # Remove BOTH lids and side faces so neither the z-buffer nor feet
        # float over the underlying +330 mm pavement.
        # 785547 was a water swatch in the original drawing, at -4.48 m,
        # 20 mm ABOVE the animated Tigris at the foot of Al Ahrar bridge.
        for eid in (835047,785547,812077,361031,827527):
            if eid in model.ids:model.changes[eid]=np.empty((0,10),'<f4')
        boulevard.adjust(model,Bay)
        import rashid as arcade
        arcade.restore(model,Bay)
        import heritage
        heritage.restore(model)
        import mamun
        mamun.finish(model,Bay)
        import oldtown
        oldtown.precinct(model,Bay)
        # The context compiler retains every real frontage along Al Rashid,
        # replacing only the clipped placeholder solids beyond the project.
        removals=root/'nafas-geodata'/'removed-proxies.json'
        if removals.exists():
            for eid in json.loads(removals.read_text()):
                if eid in model.ids and 812000<=eid<831000:
                    model.changes[eid]=np.empty((0,10),'<f4')
        # Cut the old dead end and the kerbs across the new junctions.
        streets=(361058,361059,361060,*range(785924,785931))
        Bay(model,-523.5,222.3,1,0).remove(streets,60,34,-.19,.33)
        for x,y,w,h in ((478.43,140,9.29,10.85),(480.2,8.9,9.2,8.8),(474,-89.2,12,6.14)):
            Bay(model,x,y,1,0).remove(streets[3:],w,h,-.19,.33)
        import pavilions
        pavilions.finish(model,Bay)
        # Trim the otherwise suspended plate at the western model boundary to
        # the surveyed quay instead of leaving a square slab over the water.
        Bay(model,-545,-114.2,1,-.099).remove((785931,),71.8,43.5,-1.12,.045)
        # Revit's bridge ends are cropped on the sheet boundary at y = -231.
        # Replace both halves together with bridges.js for one continuous grade.
        for eid in range(363124,363136):
            model.changes[eid]=np.empty((0,10),'<f4')
        export(model,cores)
        import dwellings
        result=dwellings.finish(model.assemble(),model.palette)
        from skins import clean
        result=clean(result,model.palette)
        # Flush plaza extension, including the entire angular quay.
        # Keep one joint pattern on either side of the old survey line.
        result[result[:,0]==247,0]=31
        palette=root/'nafas-palette.json'
        palette.write_text(json.dumps([model.palette,model.trees]))
    else:
        result=model.assemble()
    (root/'doorways.json').write_text(json.dumps(model.doors))
    return result


def main(root):
    target = root/'nafas.raw'
    src = root/'source.raw'
    if src.exists():
        (root/'nafas-palette.json').write_bytes((root/'source-colours.json').read_bytes())
    data = np.memmap(src if src.exists() else target, mode='r', dtype='<f4').reshape(-1,10)
    result = update(root, data)
    print(f'{len(data):,} survey faces -> {len(result):,} with open entrances')
    del data
    if '--dry-run' not in sys.argv:
        tmp = target.with_suffix('.entry.tmp')
        result.tofile(tmp)
        tmp.replace(target)


if __name__ == '__main__':
    main(Path(sys.argv[1]))

