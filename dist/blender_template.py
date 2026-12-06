"""RouteLab: open this script in Blender's Scripting workspace and Run Script.
Creates a NEW scene. Press Space to preview; render with Ctrl+F12.
"""
import bpy, json, math
from mathutils import Vector
DATA = json.loads(PAYLOAD_JSON)
g = DATA['graph']; result = DATA['result']
scene = bpy.data.scenes.new('RouteLab A-star')
if bpy.context.window: bpy.context.window.scene = scene
scene.render.engine = 'CYCLES'; scene.cycles.samples = 16
scene.render.resolution_x=1600; scene.render.resolution_y=1000; scene.render.resolution_percentage=100
scene.render.fps=30
world=bpy.data.worlds.new('RouteLab night'); world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(0.025,0.004,0.014,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.3; scene.world=world
points=list(g['nodes'].values()); lat=sum(p[0] for p in points)/len(points); lon=sum(p[1] for p in points)/len(points)
def xy(p,z=0): return ((p[1]-lon)*111320*math.cos(math.radians(lat)),(p[0]-lat)*111320,z)
def mat(name,color,strength):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    nt=m.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputMaterial'); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(*color,1); em.inputs[1].default_value=strength; nt.links.new(em.outputs[0],out.inputs[0]); return m
road=mat('Roads',(.045,.012,.021),.5); explored=mat('Explored',(1,.65,.012),4); route=mat('Shortest route',(1,.86,.30),10)
coords=[xy(p) for p in points]; width=max(p[0] for p in coords)-min(p[0] for p in coords); height=max(p[1] for p in coords)-min(p[1] for p in coords); extent=max(width,height,100)
def curve(name,segments,material,radius,z,frame=None):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=radius; c.bevel_resolution=1
    for segment in segments:
        s=c.splines.new('POLY'); s.points.add(len(segment)-1)
        for bp,p in zip(s.points,segment): bp.co=(*xy(p,z),1)
    o=bpy.data.objects.new(name,c); scene.collection.objects.link(o); c.materials.append(material)
    if frame is not None:
        c.bevel_factor_end=0; c.keyframe_insert('bevel_factor_end',frame=frame)
        c.bevel_factor_end=1; c.keyframe_insert('bevel_factor_end',frame=frame+3)
    return o
curve('Street network',[e['coords'] for e in g['edges']],road,extent*.00025,0)
for i,event in enumerate(result['events']):
    if event['edge'] is not None: curve('Explore '+str(i),[g['edges'][event['edge']]['coords']],explored,extent*.0007,2,1+i)
base=len(result['events'])+15
for i,edge in enumerate(result['path']): curve('Route '+str(i),[g['edges'][edge]['coords']],route,extent*.0007,5,base+i*3)
for key,text in [('start','A'),('goal','B')]:
    p=xy(g['nodes'][DATA[key]],extent*.012)
    c=bpy.data.curves.new(text,'FONT'); c.body=text; c.size=extent*.028; c.align_x='CENTER'; o=bpy.data.objects.new(text,c); scene.collection.objects.link(o); o.location=p; c.materials.append(route)
cam_data=bpy.data.cameras.new('Camera'); cam=bpy.data.objects.new('Camera',cam_data); scene.collection.objects.link(cam)
cam.location=(0,-extent*.35,extent*1.2); cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler(); cam_data.type='ORTHO'; cam_data.ortho_scale=max(width,height*1.6)*1.2; scene.camera=cam
scene.use_nodes=True
nt=scene.node_tree; nt.nodes.clear(); rl=nt.nodes.new('CompositorNodeRLayers'); glare=nt.nodes.new('CompositorNodeGlare'); glare.glare_type='FOG_GLOW'; glare.quality='HIGH'; out=nt.nodes.new('CompositorNodeComposite'); nt.links.new(rl.outputs['Image'],glare.inputs['Image']); nt.links.new(glare.outputs['Image'],out.inputs['Image'])
scene.frame_end=base+len(result['path'])*3+45; scene.frame_set(1)
scene.render.image_settings.file_format='PNG'; scene.render.filepath='//routelab_frames/'
print('RouteLab scene ready. Play timeline or render animation. Original scenes preserved.')
