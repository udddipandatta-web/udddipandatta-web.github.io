# the cloche that lifts over the work: plate with things on it, then the dome alone, same camera
import sys; sys.path.insert(0,'/home/user/w/b')
from objs import *
def P2(o,s,loc,rz=0,rx=0): o.data.transform(Matrix.Scale(s,4)); move(o,rot=(rx,0,0)); move(o,rot=(0,0,rz)); zmin=min(v.co.z for v in o.data.vertices); move(o,(loc[0],loc[1],-zmin+.02)); return o
reset(); s=bpy.context.scene; studio(.62); area((-4,1.6,1.4),(1.6,4),130); area((4,1.8,1.8),(1.6,4),100); area((0,-5,.2),(6,.5),34)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.3
steel=brushed('dome','#d3d5d8',.2,(2,2,60))
items=[P2(shoebox(),.62,(-.72,.05,0),.3),P2(coin(),.52,(-.12,-.42,0),.35),P2(bubble(),.62,(.05,.42,0),.1),P2(painting(),.54,(.6,.08,0),-.25)]
plate=lathe([(0,-.02),(1.42,-.02),(1.62,.05),(1.68,.05),(1.7,.02),(1.45,-.08),(0,-.08)],steel,128)
R=1.36
pr=[(R*math.sin(a),1.12*math.cos(a)) for a in [math.pi/2*i/28 for i in range(29)]]+[(R+.05,-.0),(R+.05,-.03),(R,-.03)]
dome=lathe(pr,steel,128); move(dome,(0,0,.06)); kn=[sphere(.12,steel,(0,0,1.36),seg=32),cyl(.05,.16,steel,(0,0,1.2))]; dome=join([dome]+kn,'dome')
c=bpy.data.cameras.new('c'); c.lens=70; co=link(bpy.data.objects.new('c',c)); s.camera=co; co.location=(0,-8.6,2.3); co.rotation_euler=(Vector((0,0,.62))-co.location).to_track_quat('-Z','Y').to_euler()
s.render.film_transparent=True; s.render.resolution_x,s.render.resolution_y=1000,620; s.cycles.samples=64; s.render.image_settings.color_mode='RGBA'
for n,vis in (('plate',items+[plate]),('dome',[dome])):
    for o in items+[plate,dome]: o.hide_render=o not in vis
    s.render.filepath=W+f'spr/{n}.png'; bpy.ops.render.render(write_still=True); print('OK',n,flush=True)
