"""Restore the mall fittings and remove overlapping guardrails from the tower link.

Run from the studio directory after exporting the GLBs. Keep the lite survey for
the distant tower, signs, water and planting. Repack both transport forms.
"""
import gzip
import json
from pathlib import Path
import struct
import subprocess
import sys

import numpy as np


ROOT = Path('public/tour/mesh')
RETAIL = ('Retail level ', 'Open retail islands', 'bentwood-cafe-chair')


def read(name):
    buf = gzip.decompress((ROOT / (name + '.bin')).read_bytes())
    length = struct.unpack_from('<I', buf, 12)[0]
    doc = json.loads(buf[20:20+length])
    raw = memoryview(buf)[28+length:]
    return doc, raw


def data(model, index):
    doc, raw = model
    acc = doc['accessors'][index]
    view = doc['bufferViews'][acc['bufferView']]
    assert 'byteStride' not in view and not acc.get('byteOffset')
    fmt = {5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}[acc['componentType']]
    width = {'SCALAR':1, 'VEC2':2, 'VEC3':3, 'VEC4':4}[acc['type']]
    return np.frombuffer(raw, fmt, acc['count']*width, view.get('byteOffset', 0)).reshape(-1, width)


def save(name, model, replacements, drop=()):
    """Remap the surviving meshes and accessors without changing node transforms."""
    doc, _ = model
    views, accessors, content = [], [], bytearray()
    remap, attrs = {}, {}
    def copy(index):
        if index in attrs:
            return attrs[index]
        source, other = replacements.get(index, (model, index))
        if isinstance(source, np.ndarray):
            arr, source = source, model
        else:
            arr = data(source, other)
        acc = source[0]['accessors'][other].copy()
        view = source[0]['bufferViews'][acc['bufferView']].copy()
        view.update(byteOffset=len(content), byteLength=arr.nbytes)
        acc.update(bufferView=len(views), count=len(arr))
        content.extend(arr.tobytes())
        content.extend(bytes(-len(content) % 4))
        views.append(view)
        attrs[index] = len(accessors)
        accessors.append(acc)
        return attrs[index]
    meshes = []
    for j, mesh in enumerate(doc['meshes']):
        if j in drop:
            continue
        remap[j] = len(meshes)
        meshes.append(mesh)
        for p in mesh['primitives']:
            p['attributes'] = {key:copy(value) for key,value in p['attributes'].items()}
            p['indices'] = copy(p['indices'])
    for node in doc['nodes']:
        if 'mesh' in node:
            old = node.pop('mesh')
            if old in remap:
                node['mesh'] = remap[old]
    doc.update(meshes=meshes, accessors=accessors, bufferViews=views, buffers=[dict(byteLength=len(content))])
    header = json.dumps(doc, ensure_ascii=False, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    file = struct.pack('<4sIII4s', b'glTF', 2, len(header)+len(content)+28, len(header), b'JSON')
    raw = file + header + struct.pack('<I4s', len(content), b'BIN\0') + content
    (ROOT / (name+'.bin')).write_bytes(gzip.compress(raw, compresslevel=6, mtime=0))


def restore_fittings():
    full, lite = read('interior'), read('interior-lite')
    originals = {m['name']:m for m in full[0]['meshes']}
    replacements, restored = {}, []
    assert full[0]['materials'] == lite[0]['materials']
    for mesh in lite[0]['meshes']:
        if not mesh['name'].split('/')[-1].strip().startswith(RETAIL) and 'Open retail islands' not in mesh['name']:
            continue
        source = originals[mesh['name']]
        restored.append(mesh['name'])
        assert len(mesh['primitives']) == len(source['primitives'])
        for p, q in zip(mesh['primitives'], source['primitives']):
            assert p['material'] == q['material'] and p['attributes'].keys() == q['attributes'].keys()
            for key, index in p['attributes'].items():
                replacements[index] = (full, q['attributes'][key])
            replacements[p['indices']] = (full, q['indices'])
            # Every span references the index order of its own source mesh.
            p.pop('extras', None)
            if 'extras' in q:
                p['extras'] = q['extras']
    assert len(restored) == 5, restored
    save('interior-lite', lite, replacements)


def clean_link():
    link = read('continuation')
    replacements, drop = {}, set()
    for j, mesh in enumerate(link[0]['meshes']):
        for p in mesh['primitives']:
            index = p['indices']
            vertices = data(link, p['attributes']['POSITION'])
            faces = data(link, index).reshape(-1, 3)
            # Double-sided hardware in the link includes coincident faces
            # in several door returns. Keep a single copy per material.
            _, vertex_id = np.unique(vertices, axis=0, return_inverse=True)
            canonical = np.sort(vertex_id.ravel()[faces], axis=1)
            _, unique = np.unique(canonical, axis=0, return_index=True)
            keep = np.zeros(len(faces), dtype=bool)
            keep[unique] = True
            if 'Low-iron insulating units' in mesh['name']:
                # The two continuous gallery rails in interior already include
                # this west return. The second set also had offset balusters.
                xyz = vertices[faces]
                rail = (abs(xyz[:,:,0]-158.609) < .05).all(1)
                rail &= (xyz[:,:,1].min(1)>186) & (xyz[:,:,1].max(1)<200.4)
                rail &= (xyz[:,:,2].min(1)>5.7) & (xyz[:,:,2].max(1)<11.9)
                keep &= ~rail
            if keep.all():
                continue
            if not keep.any():
                assert len(mesh['primitives']) == 1
                drop.add(j)
                continue
            cells = p.get('extras', {}).get('cell')
            if cells:
                prefix = np.r_[0, np.cumsum(keep)] * 3
                for k in range(0, len(cells), 8):
                    a, count = cells[k:k+2]
                    b = int(prefix[a//3])
                    cells[k:k+2] = [b, int(prefix[(a+count)//3])-b]
            replacements[index] = (faces[keep].reshape(-1, 1), index)
    if drop or replacements:
        save('continuation', link, replacements, drop)


if __name__ == '__main__':
    restore_fittings()
    clean_link()
    subprocess.run([sys.executable, 'scripts/mobile-streams.py', 'interior-lite', 'continuation'], check=True)
