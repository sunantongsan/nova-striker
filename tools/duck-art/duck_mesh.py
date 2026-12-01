"""Shared Blender geometry and lighting for Duck War building sprites."""
import math
import bpy
from mathutils import Vector

materials = {}

def paint(rgb, metal=0):
    key = (rgb, metal)
    if key not in materials:
        mat = bpy.data.materials.new(rgb)
        mat.use_fake_user = True
        mat.use_nodes = True
        bs = mat.node_tree.nodes.get("Principled BSDF")
        srgb = [int(rgb[i:i+2], 16) / 255 for i in (0, 2, 4)]
        bs.inputs["Base Color"].default_value = [((v+.055)/1.055)**2.4 if v > .04045 else v/12.92 for v in srgb] + [1]
        bs.inputs["Metallic"].default_value = metal
        bs.inputs["Roughness"].default_value = .34 if metal else .43
        materials[key] = mat
    return materials[key]


def finish(name, mat, smooth=True, bevel=0):
    o = bpy.context.object
    o.name = name
    o.data.materials.append(mat)
    for f in o.data.polygons:
        f.use_smooth = smooth
    if bevel:
        mod = o.modifiers.new("Soft cast edges", "BEVEL")
        mod.width, mod.segments = bevel, 3
        normal = o.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
        normal.keep_sharp = True
    return o


def box(name, p, size, mat, bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p)
    o = bpy.context.object
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(name, mat, False, bevel)


def oval(name, p, radii, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14, location=p)
    o = finish(name, mat)
    o.scale = radii
    return o


def cylinder(name, p, r, h, mat, sides=36, rot=(0, 0, 0), bevel=.018):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=r, depth=h, location=p, rotation=rot)
    return finish(name, mat, sides > 8, bevel)


def ring(name, p, radius, tube, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=36, minor_segments=10, location=p, rotation=rot,
                                      major_radius=radius, minor_radius=tube)
    return finish(name, mat)


def pipe(name, points, radius, mat):
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions, data.resolution_u = '3D', 8
    data.bevel_depth, data.bevel_resolution = radius, 3
    spline = data.splines.new('BEZIER')
    spline.bezier_points.add(len(points)-1)
    for pt, pos in zip(spline.bezier_points, points):
        pt.co = pos
        pt.handle_left_type = pt.handle_right_type = 'AUTO'
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)


def leaf(p, angle, length, spread, width, mat):
    # Two curved faces meet at a raised midrib and taper to a pointed, bent tip.
    verts = []
    for t,w in [(0,.12),(.30,.72),(.58,1),(.82,.62),(1,.018)]:
        x = spread*t*t + .09*t
        z = length*(1.45*t-.52*t*t)
        for side in (-1,0,1):
            y = side*w*width
            verts.append((p[0]+x*math.cos(angle)-y*math.sin(angle),p[1]+x*math.sin(angle)+y*math.cos(angle),
                          p[2]+z+(.052*w if side == 0 else 0)))
    faces=[(i,i+1,i+4,i+3) for n in range(4) for i in (3*n,3*n+1)]
    mesh=bpy.data.meshes.new('Leaf blade')
    mesh.from_pydata(verts, [], faces)
    obj=bpy.data.objects.new('Raised leaf',mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    solid=obj.modifiers.new('Leaf edge','SOLIDIFY')
    solid.thickness=.018


def light(name,pos,energy,size,color):
    bpy.ops.object.light_add(type='AREA',location=pos)
    obj=bpy.context.object;obj.name=name;obj.data.energy=energy;obj.data.shape='DISK';obj.data.size=size;obj.data.color=color
    obj.rotation_euler=(Vector((0,0,.55))-obj.location).to_track_quat('-Z','Y').to_euler()
