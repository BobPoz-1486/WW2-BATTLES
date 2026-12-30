# Iwo Jima: writes iwo.html (the game: iwo_page.html + iwo_settings.js + iwo_engine.js + iwo_play.js) and iwo_look.html (a page to look round: iwo_shell.html + iwo_look.js).
#   Both share the island, the people and the landing vehicle (iwo_island.js, iwo_men.js, iwo_lvt.js). Never edit the two pages by hand.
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
def write(page,out,*marks):
    s=R(page)
    for mark,text in marks:
        assert s.count(mark)==1,mark; s=s.replace(mark,text)
    open(os.path.join(H,out),'w',encoding='utf-8').write(s);print(out,'ok')
film=part('film_core.js',('/*PARTS*/',R('iwo_film.js')),('{ bigBlast();','{ bigBlast(); warBlast(0.9, 6000, 0.9);')) # opening shots, orders, slow motion, the view when you win
look=R('iwo_look.js');assert look.count('//MEN_MOVES\n')==1
people=R('iwo_men.js')+R('iwo_lvt.js')
write('iwo_shell.html','iwo_look.html',('//ISLAND\n',R('iwo_island.js')),('//PEOPLE\n',people+look.replace('//MEN_MOVES\n',R('manor_moves.js')+men)))
write('iwo_page.html','iwo.html',('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('iwo_settings.js')),('//ENGINE\n',R('iwo_engine.js')),('//ISLAND\n',R('iwo_island.js')),('//PEOPLE\n',people+R('manor_moves.js')+men),('//PLAY\n',R('iwo_caves.js')+R('iwo_flag.js')+film+R('iwo_play.js')))
