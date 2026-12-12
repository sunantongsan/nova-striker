"""Bake upgrade details from the bundled Duck War meshes at the game's home facing.

blender -b -P render_mounts.py -- NATIVE_BLENDER_SCRIPTS FLAME_BLEND_DIR PATCH_ASSETS
The existing build_flame_tower.py exports Flame-Duck-XX.blend. build_lookouts.py
provides the slingshot and lookout sculpts. The final colors come from the shipped atlases.
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
from PIL import Image, ImageChops
from mathutils import Vector

scripts, flame_scenes, assets = map(Path, sys.argv[sys.argv.index('--')+1:])
sys.path.insert(0, str(scripts.resolve()))
import build_lookouts

CELL = 192


def model(kind, level):
    if kind == 'flamecrew':
        bpy.ops.wm.open_mainfile(filepath=str((flame_scenes/f'Flame-Duck-{level:02}.blend').resolve()))
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        base, head, extras, _ = build_lookouts.sculpt(kind, level)
        for obj in extras:
            obj.hide_render = True
        height = 1.03 if kind == 'slingshot' else (1.48 if level >= 13 else 1.24)
        axis = build_lookouts.camera_axis
        bpy.ops.object.camera_add(location=Vector((0,0,height)) + axis*30)
        cam = bpy.context.object
        cam.rotation_euler = (-axis).to_track_quat('-Z','Y').to_euler()
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = 3.36 if kind == 'slingshot' else 3.77
        bpy.context.scene.camera = cam
    return bpy.context.scene


def detail_names(kind, tier, step):
    if step:
        return {'flamecrew':('Collar stripe',), 'slingshot':('Binding',), 'boxtower':('Eyepiece grip',)}[kind]
    return {
        'flamecrew':[('Enamel skid',),('Swept brass fin','Inset fin enamel'),('Short crown point',),('Royal medallion','Turquoise cabochon')],
        'slingshot':[('Side fin',),('Sling jewel',),('Fork wing fan',),('Wing blades',)],
        'boxtower':[('Flying buttress',),('Canopy strut','Beacon canopy trim','Glazed pagoda roof'),('Finial collar','Beacon jewel'),('Glazed pagoda roof',)]
    }[kind][tier-1]


def flat_material(value):
    mat = bpy.data.materials.new('Membership mask')
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = nodes.new('ShaderNodeEmission')
    shader.inputs['Color'].default_value = (value,value,value,1)
    mat.node_tree.links.new(shader.outputs[0],nodes.get('Material Output').inputs['Surface'])
    return mat


def detail_mask(kind, level, path):
    scene = model(kind,level)
    tier,step = divmod(level-1,3)
    names = detail_names(kind,tier,step)
    meshes = [obj for obj in scene.objects if obj.type in ('MESH','CURVE') and not obj.hide_render]
    details = [obj for obj in meshes if obj.name.split('.')[0] in names]
    # Rank bands grow along the barrel or down each arm of the fork.
    if step and kind == 'slingshot':
        details = [obj for obj in details if obj.location.z < min(o.location.z for o in details)+.001]
    elif step:
        details = [max(details,key=lambda o:o.location.x)]
    if not details:
        raise ValueError((kind,level,names))
    white,black = flat_material(1),flat_material(0)
    for obj in meshes:
        obj.data.materials.clear()
        obj.data.materials.append(white if obj in details else black)
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.cycles.use_denoising=False
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=0
    scene.render.resolution_x=scene.render.resolution_y=CELL
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    with Image.open(path) as im:
        rgba=im.convert('RGBA')
        mask=ImageChops.multiply(rgba.getchannel('R'),rgba.getchannel('A'))
    if not mask.getbbox():
        raise ValueError(f'Hidden detail for {kind} level {level}')
    return mask


def home_sprite(kind,level):
    tier,step=divmod(level-1,3)
    name=f'flameduck_{level:02}' if kind=='flamecrew' else f't_{kind}_{tier+1}'+('','_v2','_v3')[step]
    with Image.open(assets/(name+'.webp')) as im:
        base=8 if kind=='flamecrew' else 16
        x,y=base%5*CELL,base//5*CELL
        deck=im.crop((x,y,x+CELL,y+CELL)).convert('RGBA')
        return Image.alpha_composite(deck,im.crop((0,0,CELL,CELL)).convert('RGBA'))


with tempfile.TemporaryDirectory() as temp:
    for kind in ('slingshot','boxtower','flamecrew'):
        sheet=Image.new('RGBA',(2*CELL,14*CELL))
        for level in range(2,16):
            mask=detail_mask(kind,level,Path(temp)/'mask.png')
            new,old=home_sprite(kind,level),home_sprite(kind,level-1)
            if kind=='boxtower' and level==13:
                # The taller lookout's production camera raises its footprint anchor by 9.82px.
                old=old.transform(old.size,Image.Transform.AFFINE,(1,0,0,0,1,-9.82),Image.Resampling.BICUBIC)
            row=(level-2)*CELL
            sheet.paste(Image.composite(old,new,mask),(0,row))
            mounted=new.copy()
            mounted.putalpha(ImageChops.multiply(mask,new.getchannel('A')))
            sheet.paste(mounted,(CELL,row))
        sheet.save(assets/f'upgrade_{kind}.webp',quality=90,method=5)
