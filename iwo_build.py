# Iwo Jima, steps 1 and 2: joins the island, the people and the landing vehicle into iwo_shell.html (a page to look round) and writes iwo.html
#   (the shapes themselves are in iwojima.glb, made by: node iwo_models.js)
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
def part(f,*changes): # a shared file, with the few places where Iwo Jima differs
    t=R(f)
    for a,b in changes:
        assert t.count(a)>=1,('MISS in '+f,a[:140]); t=t.replace(a,b)
    return t
men=part('manor_men.js',
  ("HOW SOLDIERS MOVE in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach)","HOW SOLDIERS MOVE on Iwo Jima"),
  ("['manor', 'normandy', 'beach']","['iwo']"),
  ("const M = s.mm, gy = groundY(s.pos.x, s.pos.z); if (!s.alive)","const M = s.mm, gy = manY(s, M); if (!s.alive)"),
  ("sea = mapMode === 'beach' && !s.de, water = sea ? beachDepth(s.pos.x, s.pos.z) : 0,","sea = false, water = s.on ? 0 : iwDepth(s.pos.x, s.pos.z),"),
)
s=R('iwo_shell.html');look=R('iwo_look.js');assert look.count('//MEN_MOVES\n')==1
for mark,text in (('//ISLAND\n',R('iwo_island.js')),('//PEOPLE\n',R('iwo_men.js')+R('iwo_lvt.js')+look.replace('//MEN_MOVES\n',R('manor_moves.js')+men))):
    assert s.count(mark)==1,mark; s=s.replace(mark,text)
open(os.path.join(H,'iwo.html'),'w',encoding='utf-8').write(s);print('iwo.html ok')
