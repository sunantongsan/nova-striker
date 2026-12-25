import bpy, pathlib, sys
root=pathlib.Path(__file__).resolve().parent/'game'
names=['ref_duck','ref_turret_base','ref_hq','fork','frying_pan','pot_lid','cutting_board','mug','spoon','colander','spatula','ladle','stockpot']
for name in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(root/'kitchen-v1'/f'{name}.glb'))
    for obj in list(bpy.context.scene.objects):
        if obj.type!='MESH':continue
        bpy.context.view_layer.objects.active=obj
        mod=obj.modifiers.new('Duck Clans experimental mobile LOD','DECIMATE')
        mod.ratio=.22 if name not in ('ref_duck','ref_hq','ref_turret_base') else .28
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.export_scene.gltf(filepath=str(root/'lod'/f'{name}.glb'),export_format='GLB',export_yup=True,export_apply=True)
