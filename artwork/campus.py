"""Build the original, monochrome, isometric district pieces used by the game.
Run with Blender's Python module. The game itself needs no 3D dependencies.
Camera center and orthographic scale must match src/ui/Map.tsx.
"""
import bpy
import bmesh
import math, os, sys, subprocess, random
from pathlib import Path
from mathutils import Vector, Matrix
from math import pi, sin, cos, radians

ROOT = Path(__file__).resolve().parents[1]
out = ROOT/'output/render'
out.mkdir(parents=True,exist_ok=True)
public = ROOT/'public/campus'
public.mkdir(parents=True,exist_ok=True)
size = int(os.getenv("SIZE","768"))
samples = int(os.getenv("SAMPLES","28"))
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'
S.cycles.samples = samples
S.cycles.use_denoising = True
S.cycles.max_bounces = 5
S.cycles.diffuse_bounces=3
S.render.resolution_x = S.render.resolution_y = size
S.render.resolution_percentage = 100
S.render.film_transparent = True
S.render.image_settings.file_format = 'PNG'
S.render.image_settings.color_mode = 'RGBA'
S.render.threads_mode='FIXED'
S.render.threads=5
S.view_settings.view_transform = 'Standard'
S.view_settings.exposure=-.18
S.world = bpy.data.worlds.new("Studio")
S.world.use_nodes=True
S.world.node_tree.nodes["Background"].inputs[0].default_value=(.82,.87,.92,1)
S.world.node_tree.nodes["Background"].inputs[1].default_value=.53

def add(data,name):
    ob=bpy.data.objects.new(name,data)
    S.collection.objects.link(ob)
    return ob
def aim(ob,target):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
cam=add(bpy.data.cameras.new("Architect"),"Isometric")
cam.data.type="ORTHO"
cam.data.ortho_scale=2.18
angle=radians(37)
center=.375
cam.location=(0,-9*cos(angle),9*sin(angle)+center)
aim(cam,(0,0,center))
S.camera=cam
def area(pos,w,power,color=(1,1,1)):
    l=add(bpy.data.lights.new("Studio panel","AREA"),"Studio")
    l.location=pos
    l.data.shape='DISK'
    l.data.size=w
    l.data.energy=power
    l.data.color=color
    aim(l,(0,0,.12))
area((-3.3,-3.1,5.7),2.9,365,(1,.975,.94))
area((1.3,2.4,3.5),2.4,85,(.94,.96,1))

def mat(name,c,rough=.6,met=.04):
    m=bpy.data.materials.new(name); m.use_nodes=True
    n=m.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=(*c,1)
    n.inputs['Roughness'].default_value=rough
    n.inputs['Metallic'].default_value=met
    return m
white=mat("Ivory",(.79,.797,.8))
stone=mat("Paper",(.68,.69,.685))
slab=mat("Edge",(.51,.535,.55))
concrete=mat("Concrete",(.37,.394,.4))
shade=mat("Slate",(.161,.18,.188))
frame=mat("Iron",(.082,.093,.098),.45,.22)
glass=mat("Smoked",(.039,.05,.059),.26,.25)
signal=mat("Vermilion",(1,.085,.009),.49,.07)
leaf=mat("Ash",(.255,.29,.28))
tin=mat("Silver",(.57,.6,.61),.35,.43)
mark=mat("Pumpkin",(.84,.162,.029),.64)
parts=[]
rot = 0
def mesh(name,v,faces,material,bevel=0):
    data=bpy.data.meshes.new(name)
    data.from_pydata(v,[],faces)
    m=bmesh.new()
    m.from_mesh(data)
    bmesh.ops.recalc_face_normals(m,faces=m.faces[:])
    m.to_mesh(data)
    m.free()
    ob=add(data,name)
    if bevel:
        b=ob.modifiers.new("Soft corners",'BEVEL')
        b.width=bevel
        b.segments=3 if bevel>.006 else 2
        b.harden_normals=True
        ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    ob.data.materials.append(material)
    parts.append(ob)
    return ob
def local(x,y,z):
    return (x*cos(rot)-y*sin(rot),x*sin(rot)+y*cos(rot),z)
def prism(name,loop,z,h,m=white,b=.006,top=1):
    n=len(loop)
    verts=[(x,y,z) for x,y in loop]+[(x*top,y*top,z+h) for x,y in loop]
    faces=[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]
    return mesh(name,verts,faces,m,b)
def box(x,y,z,a,b,h,m=white,r=.007,az=0):
    p=prism("Block",[(-a/2,-b/2),(a/2,-b/2),(a/2,b/2),(-a/2,b/2)],0,h,m,r)
    p.location=local(x,y,z)
    p.rotation_euler.z=rot+az
    return p
def disk(x,y,z,r,h,m=white,n=48,b=.004,top=1,az=0):
    p=prism("Ring",[(r*cos(i*pi*2/n+az),r*sin(i*pi*2/n+az)) for i in range(n)],0,h,m,b,top)
    p.location=local(x,y,z)
    p.rotation_euler.z=rot
    return p
def pole(a,b,r,m=frame,n=12):
    u=Vector(local(*a)); v=Vector(local(*b)); d=v-u
    p=disk(0,0,0,r,d.length,m,n,0)
    p.location=u
    p.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return p
def ball(x,y,z,r,m,scale=(1,1,1),sub=2):
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    p=mesh("Crown",[v.co[:] for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],m,0)
    p.location=local(x,y,z)
    p.scale=scale
    bm.free()
    return p
def tree(x,y,k=1,c=leaf,kind=0):
    disk(x,y,.005,.014*k,.12*k,frame,8,0)
    if kind==1:
        disk(x,y,.063*k,.082*k,.226*k,c,8,.002,.045)
    else:
        ball(x,y,.165*k,.085*k,c,(.9,.9,1.18),2)
def grove(p):
    for i,(x,y,k) in enumerate(p):
        tree(x,y,k,[leaf,shade,concrete,leaf][i%4],int(i%3==1))
def plate():
    global rot
    rot=0
    disk(0,0,-.135,.907,.089,slab,6,.014,1,pi/6)
    disk(0,0,-.076,.928,.079,stone,6,.013,1,pi/6)
    # The small inlaid connectors continue across districts.
    for i in range(6):
        a=i*pi/3
        box(.752*cos(a),.752*sin(a),.003,.084,.12,.006,slab,.001,a)
        for j in (-1,0,1):
            box(.754*cos(a)-j*.032*sin(a),.754*sin(a)+j*.032*cos(a),.009,.063,.013,.002,white,0,a)
    rot=-pi/6
def antenna(x,y,z,h):
    disk(x,y,z,.021,.04,frame,12)
    disk(x,y,z,.008,h,tin,10,0)
    disk(x,y,z+h-.042,.01,.046,signal,10,0)
def plinth(x,y,a,b):
    box(x,y,.006,a,b,.027,slab,.006)
    box(x,y,.032,a-.034,b-.034,.018,white,.003)
def floors(x,y,z,w,d,number,h,trim=white,lines=True):
    box(x,y,z,w-.045,d-.042,h*number,glass,.011)
    for i in range(number):
        box(x,y,z+h*i+h*.61,w,d,h*.39,trim,.005)
    for sign in [-1,1]:
        for sign2 in [-1,1]:
            box(x+sign*(w/2-.03),y+sign2*(d/2-.03),z,.034,.034,h*number,white,.002)
    if lines:
        for i in range(1,round(w/.1)):
            box(x-w/2+w*i/round(w/.1),y-d/2+.018,z,.011,.012,number*h,slab,.001)
    box(x,y,z+number*h,w-.027,d-.027,.009,stone,.001)
    return z+number*h
def panel(x,y,z,w=.18,d=.19):
    box(x,y,z,w,d,.011,shade,.003)
    for i in [-1,0,1]:
        box(x+i*w/4,y,z+.011,.004,d,.002,slab,0)
    box(x,y,z+.011,w,.005,.002,slab,0)
def hq(level=0):
    plinth(0,0,1.02,.76)
    floors(0,0,.05,.94,.65,1,.114)
    z=floors(-.135,.049,.164,.454,.472,5+level,.113)
    box(-.319,-.188,.164,.075,.028,z-.166,signal,.004)
    box(-.134,.045,z,.28,.31,.066,white,.008)
    panel(-.135,.052,z+.067,.20,.2)
    antenna(-.248,.169,z+.062,.17)
    z2=floors(.247,-.035,.164,.303,.45,3+level,.104,white,False)
    box(.24,-.035,z2,.19,.25,.044,slab,.006)
    box(.24,-.035,z2+.042,.15,.22,.01,white,.003)
    box(.04,-.355,.105,.234,.143,.018,signal,.004)
    for i in range(3):
        box(.04,-.40-i*.03,.007,.26,.04,.038-.012*i,slab,.004)
    grove([(-.584,-.268,.93),(-.59,-.13,.7),(-.592,.22,1.12),(.577,.1,.84),(.573,-.05,.68),(.518,-.367,.97),(-.34,-.469,.73)])
    if level:
        floors(.22,.374,.005,.42,.225,level+1,.109,white,False)
        box(.406,.382,.006,.033,.202,.109*(level+1),signal,.002)
def server():
    plinth(0,.058,1.04,.767)
    for j in [-1,1]:
        x=0;y=.062+j*.18
        box(x,y,.054,.944,.323,.316,white,.012)
        box(x+.012,y,.078,.955,.332,.214,shade,.004)
        for i in range(13):
            box(-.42+i*.07,y-.165,.076,.025,.024,.218,concrete,.003)
        for i in range(4):
            box(.488,y-.126+.084*i,.079,.013,.044,.207,frame,.001)
        box(-.272,y-.177,.056,.056,.021,.315,signal,.002)
        box(.001,y,.368,.8,.24,.016,slab,.003)
        for i in [-1,0,1]:
            xx=i*.254
            box(xx,y,.382,.21,.206,.052,white,.008)
            disk(xx,y,.434,.078,.009,frame,32,.002)
            disk(xx,y,.443,.057,.009,shade,32,.002)
            disk(xx,y,.451,.021,.007,slab,16,.002)
            for k in range(5):
                a=k*2*pi/5
                box(xx+.04*cos(a),y+.04*sin(a),.451,.048,.01,.004,slab,.001,a-.25)
    for i in range(3):
        box(-.257+.13*i,-.43,.006,.093,.168,.087,slab,.004)
        box(-.257+.13*i,-.43,.091,.095,.128,.012,concrete,.003)
    grove([(-.576,-.161,.84),(-.58,.025,1.1),(-.57,.25,.86),(.45,-.394,.97),(.31,-.474,.72),(.578,.022,.74)])
def model():
    # A deliberately simple, separated three-layer model with a copper core.
    plinth(0,0,.84,.84)
    for i in range(3):
        w=.757-i*.062
        z=.05+.174*i
        box(0,0,z,w-.083,w-.083,.117,frame if i!=1 else signal,.021)
        box(0,0,z+.093,w,w,.077,white,.023)
        for j in range(6):
            box(-w/2+.115+j*(w-.23)/5,-w/2+.035,z+.012,.012,.019,.06,slab if i!=1 else white,.002)
    box(0,0,.567,.474,.474,.032,slab,.008)
    box(0,0,.595,.36,.36,.029,white,.008)
    box(0,0,.623,.206,.206,.023,signal,.008)
    for j in range(4):
        box(.461,.225-j*.15,.009,.093,.087,.047,concrete,.004)
    grove([(-.568,.18,.95),(-.574,-.02,.78),(-.534,-.249,.93),(.406,-.434,.88),(.266,-.522,.78),(-.124,-.55,.65)])
def roof(x,y,z,w,d,h,m):
    verts=[]
    for dy in [-d/2,d/2]:
        verts.extend([(-w/2,dy,0),(w/2,dy,0),(0,dy,h)])
    p=mesh("Pediment",verts,[(0,1,2),(3,4,5),(0,3,4,1),(0,3,5,2),(1,4,5,2)],m,.005)
    p.location=local(x,y,z); p.rotation_euler.z=rot
def bank():
    for i in range(4):
        box(0,-.03,.005+.034*i,.963-.045*i,.845-.06*i,.034,stone if i%2==0 else white,.004)
    box(0,.096,.14,.695,.391,.363,shade,.01)
    for row in range(4):
        for i in range(5):
            if i in (1,2,3) and row in (1,2):continue
            x=-.339+i*.1695;y=-.28+.18*row
            disk(x,y,.14,.062,.039,white,16,.004)
            disk(x,y,.176,.044,.269,white,16,.002,.9)
            box(x,y,.445,.119,.102,.047,white,.003)
    box(0,0,.49,.894,.72,.072,white,.006)
    box(0,0,.561,.833,.705,.027,concrete,.003)
    roof(0,0,.579,.94,.785,.201,white)
    roof(0,-.397,.604,.698,.016,.13,shade)
    p=disk(0,-.405,.649,.047,.014,signal,36,.002)
    p.rotation_euler.x=pi*.5
    grove([(-.548,.197,.93),(-.571,.017,.78),(-.56,-.152,.96),(.561,.18,.89),(.566,-.132,.94),(.419,-.426,.69)])

def radio():
    global rot
    plinth(0,.025,.8,.624)
    floors(0,.04,.05,.739,.549,2,.085)
    disk(-.09,.07,.22,.222,.094,slab)
    disk(-.09,.07,.308,.151,.092,frame)
    # Parabolic dish and focal receiver point toward the bay.
    centre=Vector(local(-.09,.07,.424))
    up=Vector((-.509,-.355,.784)).normalized()
    mat=up.to_track_quat('Z','Y').to_matrix()
    vertices=[]
    faces=[]
    for r in range(12):
        u=.001+.398*r/11
        for i in range(64):
            a=2*pi*i/64
            vertices.append(centre + mat @ Vector((u*cos(a),u*sin(a),.188*(u/.4)**2)))
    for j in range(11):
        for i in range(64):
            a=j*64+i;b=j*64+(i+1)%64
            faces.append((a,b,b+64,a+64))
    bowl=mesh("Dish",vertices,faces,white)
    for face in bowl.data.polygons:face.use_smooth=True
    s=bowl.modifiers.new("Wall","SOLIDIFY")
    s.thickness=.027
    rot=0
    p=centre+up*.436
    for i in range(3):
        pole(vertices[64*11+round(64*i/3)],p,.009,frame)
    pole(p-up*.052,p+up*.043,.039,signal,24)
    rot=-pi/6
    for j in range(3):
        panel(.285,-.138+.143*j,.22,.119,.119)
    antenna(.318,.274,.221,.281)
    grove([(-.507,.139,.85),(-.546,-.039,1.11),(-.53,-.211,.73),(-.357,-.394,.7),(.249,-.43,.9),(.444,-.309,1.11),(.513,-.148,.8),(.547,.16,.68)])
def product():
    # The customer pavilion is a cylindrical, open public forum.
    disk(0,.035,.005,.548,.052,slab,64,.008)
    disk(0,.035,.057,.513,.032,white,64)
    disk(0,.035,.086,.399,.295,glass,64,.015)
    for i in range(24):
        a=pi*i/12
        if i in [16,17,18,19,20]:continue
        box(cos(a)*.41,.035+sin(a)*.41,.089,.061,.046,.3,white,.006,a)
    disk(0,.035,.383,.468,.053,white,64,.01)
    disk(0,.035,.429,.339,.02,concrete,64)
    disk(0,.035,.448,.281,.039,white,64)
    disk(0,.035,.484,.227,.136,glass,64)
    disk(0,.035,.616,.271,.038,white,64)
    disk(0,.035,.653,.172,.012,slab,64)
    disk(0,.035,.662,.127,.01,signal,64)
    box(0,-.388,.247,.344,.181,.029,signal,.005)
    for i in range(2):
        box(0,-.523-.055*i,.006,.266,.058,.061-.029*i,white,.003)
    for i in range(3):
        box(-.605+.03*i,.026,.013,.021,.229,.04,slab,.003)
    grove([(-.397,-.397,1.05),(-.546,-.294,.78),(.471,-.395,.75),(.592,-.22,1.1),(.6,-.062,.92),(-.624,.194,.8),(-.42,.38,.97)])
def tower():
    plinth(-.04,0,.671,.671)
    disk(-.04,0,.048,.281,.116,frame,8,.005,1,pi/8)
    disk(-.04,0,.16,.301,.033,white,8,.004,1,pi/8)
    for j in [-1,1]:
        for k in [-1,1]:
            pole((-.04+j*.192,k*.192,.17),(-.04+j*.063,k*.063,.686),.029,slab,8)
            pole((-.04+j*.153,k*.153,.29),(-.04-j*.084,k*.084,.59),.012,slab,8)
    disk(-.04,0,.185,.079,.46,white,24,.004,.81)
    disk(-.04,0,.567,.107,.045,signal)
    disk(-.04,0,.612,.132,.114,white,48,.008,1.49)
    disk(-.04,0,.725,.216,.023,slab)
    disk(-.04,0,.746,.178,.082,glass)
    disk(-.04,0,.827,.213,.032,white)
    disk(-.04,0,.859,.115,.046,slab)
    disk(-.04,0,.9,.039,.17,white,16,.002,.66)
    disk(-.04,0,1.05,.021,.108,signal,16,.002,.79)
    pole((-.04,0,1.15),(-.04,0,1.316),.009,frame,10)
    ball(-.04,0,1.309,.022,signal)
    for j in [-1,1]:
        floors(.346,.04+j*.137,.004,.254,.239,2,.087,white,False)
        panel(.346,.04+j*.137,.188,.157,.158)
    grove([(-.54,-.235,.81),(-.611,-.043,.72),(-.536,.113,1.19),(.352,-.345,.69),(.451,-.259,.85),(.204,-.44,.96),(-.273,-.474,.95),(.566,.037,.86)])
def joint_lab(level=1):
    # An observatory with a pair of orbits, anchored to a low cylindrical lab.
    h=.05+.094*level
    disk(0,0,.004,.49,.046,stone)
    disk(0,0,.05,.43,h,glass)
    for l in range(level+1):
        disk(0,0,.046+l*.094,.443,.029,white)
    disk(0,0,.036+h,.461,.055,white)
    disk(0,0,.091+h,.316,.028,slab)
    hub=h+.399
    for axis in range(2+(level==3)):
        angle=axis*pi/3+.48
        def pt(i):
            r=2*pi*i/32
            u=.356*cos(r)
            v=.185*sin(r)
            return (u*cos(angle)-v*sin(angle),u*sin(angle)+v*cos(angle),hub+.26*sin(r))
        for i in range(32):
            pole(pt(i),pt(i+1),.014,tin if axis!=1 else shade,8)
        ball(*pt(1+axis*4),.04,signal)
    ball(0,0,hub,.106,signal,sub=3)
    box(0,-.432,.012,.17,.089,.128,white)
    box(0,-.497,.125,.226,.143,.02,signal)
    for i in range(3):
        box(0,-.616+i*.042,.003,.252,.042,.012*(i+1),slab)
    grove([(-.475,.22,.79),(-.569,.07,.9),(-.46,-.327,1.05),(.413,-.404,.81),(.5,-.242,.68),(.575,.01,.96)])

def exchange_center(level=1):
    # Paired office towers with a glass bridge.
    plinth(0,.01,1.01,.76)
    floors(0,0,.05,.957,.616,1,.125)
    for side in [-1,1]:
        n=level+(3 if side==1 else 1)
        x=side*.241
        h=floors(x,.036,.175,.373,.416,n,.109,stone)
        for j in (-.133,0,.133):
            box(x+j,-.179,.175,.023,.027,h-.175,white,.002)
        box(x,.036,h,.418,.467,.037,white)
        box(x-.048,.064,h+.037,.21,.2,.052,slab)
        panel(x-.048,.064,h+.089,.188,.18)
        box(x+.177,-.181,.049,.025,.037,h-.04,signal if side==1 else white)
    box(0,.021,.245+.099*level,.2,.157,.056,glass)
    box(0,.021,.301+.099*level,.216,.179,.022,white)
    box(-.18,-.325,.145,.356,.16,.024,signal)
    for j in range(4):
        box(-.18,-.51+j*.036,.005,.36,.041,.011*(j+1),stone)
    grove([(-.59,.094,.95),(-.54,-.261,.81),(.56,.175,1.02),(.31,-.465,.83),(.458,-.382,.9)])

def commons(level=1):
    # Open forum, built around a shared courtyard.
    disk(0,0,.006,.528,.04,slab,12)
    disk(0,0,.044,.467,.025,white,12)
    for i in range(6):
        phi=2*pi*i/6+pi/6
        x,y=.382*cos(phi),.382*sin(phi)
        n=1+(level if i<3 else 0)
        disk(x,y,.066,.173,.103*n,glass,6,.003,1,pi/6)
        for j in range(n):
            disk(x,y,.12+j*.103,.185,.04,stone if j<n-1 else white,6,.003,1,pi/6)
        disk(x,y,.158+(n-1)*.103,.13,.011,slab,6,.002,1,pi/6)
        disk(x,y,.17+(n-1)*.103,.089,.026,signal if i<3 else white,6,.003,1,pi/6)
    disk(0,0,.067,.175,.057,concrete,18)
    ball(0,0,.26,.136,signal,(1,1,1),2)
    grove([(-.538,.238,.95),(-.596,-.076,.7),(-.368,-.467,.74),(.557,-.037,.85),(.435,.413,.82)])

def construction():
    # Half-built frame and cantilever crane.
    plinth(0,0,.91,.61)
    for x in (-.41,0,.41):
        for y in (-.254,.254):
            box(x,y,.046,.041,.041,.225,concrete)
    box(0,0,.248,.914,.615,.028,slab)
    for i in range(4):
        box(-.292+.206*i,-.319,.022,.123,.02,.033,signal)
    x,y=-.316,.121
    for a in [-1,1]:
        for b in [-1,1]:
            pole((x+a*.045,y+b*.045,.274),(x+a*.045,y+b*.045,.848),.012,mark)
    for i in range(5):
        z=.28+i*.111
        pole((x-.045,y-.045,z),(x+.045,y-.045,z+.111),.011,mark)
        pole((x+.045,y+.045,z),(x+.045,y-.045,z+.111),.011,mark)
        box(x,y,z,.106,.106,.016,mark)
    box(.007,y,.82,1.088,.096,.05,signal)
    box(x,y,.814,.071,.074,.197,signal)
    box(-.476,y,.746,.13,.102,.086,shade)
    pole((x,y,1.002),(.469,y,.872),.008,frame)
    pole((x,y,1.002),(-.529,y,.872),.008,frame)
    pole((.391,y,.82),(.391,y,.58),.006,frame)
    ball(.391,y,.569,.024,signal)
    for i in range(3):
        box(.315,-.419,.012+.042*i,.265,.105,.04,stone)
    grove([(-.511,-.234,.76),(-.532,-.04,.84),(.47,.25,.63)])

def build(name,fn):
    global parts
    for p in parts:
        bpy.data.objects.remove(p,do_unlink=True)
    parts=[]
    plate()
    fn()
    S.render.filepath=str(out/(name+".png"))
    bpy.ops.render.render(write_still=True)
    subprocess.run(['cwebp','-quiet','-m','6','-q','95','-alpha_q','100',S.render.filepath,'-o',str(public/(name+'.webp'))],check=True)

if __name__=='__main__':
    all_districts={
        'hq':hq, 'fleet':server,'research':radio,'train':model,
        'capital':bank,'news':tower,'product':product,
        'hq2':lambda:hq(1),'hq3':lambda:hq(2),
    }
    all_districts['construction']=construction
    for key,fn in [('science',joint_lab),('commerce',exchange_center),('ecosystem',commons)]:
        for level in (1,2,3):
            all_districts[key+str(level)]=lambda fun=fn,n=level:fun(n)
    for name in sys.argv[1:] or all_districts:
        build(name,all_districts[name])
