# takes the old fighter pilot mission off the Pearl Harbor page; the new flight is its own page, pearl_air.html. Run after pearl_flight.py.
#   python3 pearl_newflight.py [pearl.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
#   Only the ways in are taken out. The old flight's code stays, because the gunner part shares its island, damage and sounds.
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'pearl.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'pilotMenuBtn' in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
LINK='<a class="btn%s" href="pearl_air.html" style="text-decoration:none">The Fighter Pilot</a>'
rep('id="startBtn">Part 1: Gunner</button>','id="startBtn">Play</button>')
rep('<button class="btn" id="pilotMenuBtn">Part 2: Fighter pilot</button>',LINK%' alt')
a=s.index('<!-- Part 2 briefing -->'); b=s.index('<!-- Between waves -->',a); s=s[:a]+s[b:] # the old briefing
rep('Next: Part 2, where you fly as a fighter pilot.','Next: The Fighter Pilot, where you take off and fight back.')
rep('id="againBtn">Play again</button>','id="againBtn">Play again</button>'+LINK%'')
rep("['menu', 'pilotMenu', 'between',","['menu', 'between',")
rep("$('pilotMenuBtn').onclick = () => show('pilotMenu');\n$('pilotBackBtn').onclick = () => show('menu');\n$('pilotBtn').onclick = () => { initAudio(); playIntro('pilot', startPilot); };\n",'')
a=s.index(' In Part 2 you fly a P-40'); b=s.index(' A historical anti-aircraft gunner',a); s=s[:a]+s[b:]
open(F,'w',encoding='utf-8',newline='').write(s);print('pearl new flight ok')
