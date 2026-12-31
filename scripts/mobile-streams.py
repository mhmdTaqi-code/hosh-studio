"""Lossless, byte-aligned transport for the static Three.js readers.
Run with numpy from the studio root. Never alters the original survey files.
"""
from pathlib import Path
import gzip, json, struct, zlib, hashlib
import numpy as np

def layout(buf):
    n = struct.unpack_from('<I', buf, 12)[0]
    return json.loads(buf[20:20+n]), 28+n

def approach(buf):
    # The walking plaza displays only these two roles. The basement scene
    # continues to request its own complete model, including parked vehicles.
    a, offset = layout(buf)
    nodes = [n for n in a['nodes'] if 'mesh' in n and n['extras']['role'] in ('ramp', 'parking')]
    meshes, accessors, views = [], [], []
    data = bytearray()
    remap, attrs, chunks = {}, {}, {}
    def attr(i):
        if i not in attrs:
            r = a['accessors'][i].copy()
            j = r['bufferView']
            if j not in chunks:
                v = a['bufferViews'][j].copy()
                off = offset + v.get('byteOffset',0)
                chunks[j] = len(views)
                v['byteOffset'] = len(data)
                data.extend(buf[off:off+v['byteLength']])
                data.extend(bytes(-len(data)%4))
                views.append(v)
            r['bufferView'] = chunks[j]
            attrs[i] = len(accessors)
            accessors.append(r)
        return attrs[i]
    for node in nodes:
        i = node['mesh']
        if i not in remap:
            m = a['meshes'][i]
            for part in m['primitives']:
                part['indices'] = attr(part['indices'])
                part['attributes'] = {k:attr(v) for k,v in part['attributes'].items()}
            remap[i] = len(meshes)
            meshes.append(m)
        node['mesh'] = remap[i]
    assert not a.get('images') and nodes
    a.update(nodes=nodes, meshes=meshes, accessors=accessors, bufferViews=views,
             scenes=[dict(nodes=list(range(len(nodes))))], scene=0, buffers=[dict(byteLength=len(data))])
    info = json.dumps(a,separators=(',',':'),ensure_ascii=False).encode()
    info += b' '*(-len(info)%4)
    return struct.pack('<4sIII4s',b'glTF',2,len(data)+len(info)+28,len(info),b'JSON')+info+struct.pack('<I4s',len(data),b'BIN\0')+data

def pack(raw, records):
    buf = bytearray(raw)
    ops = []
    for offset, count, size, width in sorted(set(records)):
        if count*size*width<512: continue
        src = np.frombuffer(raw,'<u'+str(size),count*width,offset).reshape(-1,width)
        delta = src.copy()
        delta[1:] -= src[:-1]
        xor = src.copy()
        xor[1:] ^= src[:-1]
        # Select a predictor independently per accessor. No quantisation.
        samples = [src.tobytes(), src.view('B').T.tobytes(),delta.view('B').T.tobytes(),xor.view('B').T.tobytes()]
        costs = [len(zlib.compress(s,1)) for s in samples]
        mode = costs.index(min(costs))
        if not mode:continue
        end = offset+src.nbytes
        if ops:assert offset>=ops[-1][0]+ops[-1][1]*ops[-1][2]*ops[-1][3]
        ops.append([offset,count,size,width,mode])
        buf[offset:end] = samples[mode]
    header = json.dumps(ops,separators=(',',':')).encode()
    header += b' '*(-len(header)%4)
    return gzip.compress(struct.pack('<4sI',b'MTP1',len(header))+header+buf,compresslevel=6,mtime=0)

def make(site, key):
    name = 'b1' if key=='approach' else key
    p = Path('public',site,'mesh',name+'.bin')
    raw = gzip.decompress(p.read_bytes())
    if key=='approach': raw=approach(raw)
    a, base = layout(raw)
    records = []
    for acc in a['accessors']:
        view = a['bufferViews'][acc['bufferView']]
        if 'byteStride' in view: continue
        records.append([base+view.get('byteOffset',0)+acc.get('byteOffset',0), acc['count'],
           {5121:1,5123:2,5125:4,5126:4}[acc['componentType']],{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[acc['type']]])
    return p, raw, records
if __name__=='__main__':
    folder=Path('public/tour/stream')
    folder.mkdir(exist_ok=True)
    for site,keys in [('hospital','campus context shell-lite inside equipment-lite passages grounds-lite district'),('tour','skyline mansour spire-lite approach motorpool avenue interior-lite continuation district-lite rahman-lite crossings-lite')]:
        for key in keys.split():
            import sys
            if len(sys.argv)>1 and key not in sys.argv: continue
            p,raw,records=make(site,key)
            encoded=pack(raw,[tuple(r) for r in records])
            (folder/(key+'.bin')).write_bytes(encoded)
            print(key,p.stat().st_size,len(encoded),hashlib.sha256(raw).hexdigest(),flush=True)
    for key in ['clinic0','clinic1','gallery0','gallery1','gallery2']:
        if len(sys.argv)>1 and key not in sys.argv: continue
        p=Path('public/tour/passages',key+'.lux')
        raw=gzip.decompress(p.read_bytes())
        w,h=struct.unpack_from('<II',raw)
        encoded=pack(raw,[(24,w*h,1,(len(raw)-24)//(w*h))])
        (folder/(key+'.lux')).write_bytes(encoded)
        print(key,p.stat().st_size,len(encoded),hashlib.sha256(raw).hexdigest(),flush=True)
