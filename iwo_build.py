# Iwo Jima, step 1: puts iwo_island.js into iwo_shell.html (a page to look round the island) and writes iwo.html
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
s=R('iwo_shell.html');assert s.count('//ISLAND\n')==1
open(os.path.join(H,'iwo.html'),'w',encoding='utf-8').write(s.replace('//ISLAND\n',R('iwo_island.js')));print('iwo.html ok')
