# Midway: writes midway.html, the game (mid_page.html + the pieces below), and midway_look.html, the flying tryout page (mid_shell.html). Never edit those two by hand.
#   Settings: mid_settings.js. The shapes are in midway.glb, made by: node mid_models.js, and in midfleet.glb (ships, Zero, deck crews), made by: node mid_fleet.js
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
def fill(text,*marks):
    for m,t in marks:
        assert text.count(m)==1,(m,text.count(m)); text=text.replace(m,t)
    return text
MN=R('manor_men.js'); MN=MN[MN.index('const mnClips'):MN.index('const menOn')]+MN[MN.index('const mP = V()'):MN.index('/* ---------- Every frame')]
assert 'const MN_SPLIT' not in MN
ships=fill(R('mid_ships.js'),('//MOVES\n',R('manor_moves.js')+'const MN_SPLIT = new Map();\n'+MN)) # the soldiers' real human moves, for the deck crews
page=fill(R('mid_shell.html'),('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('mid_settings.js')),('//SKY\n',R('mid_sky.js')),('//PLANE\n',R('mid_plane.js')),('//SHIPS\n',ships))
open(os.path.join(H,'midway_look.html'),'w',encoding='utf-8').write(page);print('midway_look.html ok',len(page)//1000,'KB')
FC=R('film_core.js'); film=fill(R('film_core.js'),('/*PARTS*/',R('mid_film.js')),('phase = film.back;','G.phase = film.back;'),('film.back = phase; phase =','film.back = G.phase; G.phase ='),("if (phase === 'paused')","if (G.phase === 'paused')"),('  if (ac) { const t = ac.currentTime, o','  const ac = snd.ac, master = snd.out; if (ac && snd.on) { const t = ac.currentTime, o'),(FC[FC.index('function explosionFlash'):FC.index('function updateFilm')],'')) # opening shots, orders, slow motion, the view when you win
tools=R('mid_shell.html'); tools=tools[tools.index('const $ = id'):tools.index('//SKY')]
game=fill(R('mid_page.html'),('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('mid_settings.js')),('//CAMP\n',R('camp.js')),('//TOOLS\n',tools),('//SKY\n',R('mid_sky.js')),('//PLANE\n',R('mid_plane.js')),('//SHIPS\n',ships),('//GAME\n',R('mid_game.js')),('//SEARCH\n',R('mid_search.js')),('//DIVE\n',R('mid_dive.js')),('//LAST\n',R('mid_last.js')),('//FILM\n',film))
open(os.path.join(H,'midway.html'),'w',encoding='utf-8').write(game);print('midway.html ok',len(game)//1000,'KB')
