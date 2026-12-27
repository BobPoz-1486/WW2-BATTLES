import sys
exec(open('look.py').read().split("def run")[0])
JS='''()=>G.ev(`(()=>{const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const L={};let calls=0,tot=0;
scene.traverseVisible(o=>{if(!(o.isMesh||o.isSprite))return;if(o.isSprite){return}const g=o.geometry;const n=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);if(!n)return;if(o.frustumCulled&&!fr.intersectsObject(o))return;calls+=Array.isArray(o.material)?o.material.length:1;tot+=n;
let p=o.parent,path='';for(let k=0;k<3&&p;k++){path+=(p.type+(p.children.length))+'<';p=p.parent}
const nm=(o.isInstancedMesh?'inst':'mesh')+' '+(o.material.color?o.material.color.getHexString():'')+(o.material.map?'+map':'')+' '+Math.round(n/(o.isInstancedMesh?Math.max(1,o.count):1))+'t '+path;const q=L[nm]=L[nm]||[0,0,0];q[0]+=n;q[1]++;q[2]+=o.isInstancedMesh?o.count:1});
return JSON.stringify([Math.round(tot),calls,Object.entries(L).sort((a,b)=>b[1][0]-a[1][0]).slice(0,26),Object.entries(L).sort((a,b)=>b[1][1]-a[1][1]).slice(0,14)])})()`)'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':860,'height':484});g.goto(f'http://127.0.0.1:{sv.server_port}/{sys.argv[1]}_t.html',wait_until='domcontentloaded');g.wait_for_function('window.G',timeout=60000);g.wait_for_timeout(4000)
    g.evaluate('c=>G.ev(c)',sys.argv[2]);g.wait_for_timeout(5000)
    for yaw in (['0','1.6','3.1','4.7'] if len(sys.argv)<4 else sys.argv[3].split(',')):
        g.evaluate(f"G.ev('usingMouse=false;foot.yaw={yaw};foot.pitch=0;player.hp=100')");g.wait_for_timeout(700)
        r=json.loads(g.evaluate(JS));print('YAW',yaw,r[0],r[1],g.evaluate("G.ev('[renderer.info.render.triangles,renderer.info.render.calls]')"))
        if yaw=='0' or len(sys.argv)>4:
            for k in r[2]: print('  T',[round(x) for x in k[1]],k[0])
            for k in r[3]: print('  C',k[1][1],k[0])
    b.close()
