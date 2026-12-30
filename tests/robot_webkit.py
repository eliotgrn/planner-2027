"""python3 tests/robot_webkit.py : le robot sur WebKit, le moteur de Safari (paquets webkit2gtk-driver et xvfb)"""
import json,subprocess,sys,time,urllib.request,base64,threading,http.server,functools,os
ICI=os.path.dirname(os.path.abspath(__file__));DIR=ICI+'/../docs';PORT,W,HH,PLEIN,PART,PARTS=map(int,sys.argv[1:7])
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): return DIR+'/'+(p.split('?')[0].replace('/planner-2027/','') or 'index.html')
    def log_message(s,*a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever,daemon=True).start()
env={**os.environ,'GDK_BACKEND':'x11','WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS':'1','NO_AT_BRIDGE':'1'}
x=subprocess.Popen(start_new_session=True,args=['xvfb-run','-a','-s','-screen 0 1400x1000x24','WebKitWebDriver','--port=%d'%(PORT+1)],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def w(m,p,b=None):
    r=urllib.request.Request('http://127.0.0.1:%d%s'%(PORT+1,p),method=m,data=None if b is None else json.dumps(b).encode(),headers={'content-type':'application/json'})
    try:return json.load(op.open(r,timeout=120))['value']
    except urllib.error.HTTPError as e:raise Exception(e.read().decode()[:400])
for _ in range(40):
    try:op.open('http://127.0.0.1:%d/status'%(PORT+1),timeout=5);break
    except Exception:time.sleep(.5)
s=w('POST','/session',{'capabilities':{'alwaysMatch':{'webkitgtk:browserOptions':{'binary':'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser','args':['--automation']}}}})['sessionId'];S='/session/'+s
js=lambda c,*a:w('POST',S+'/execute/sync',{'script':c,'args':list(a)})
def tap(q):
    e=js("const l=[...document.querySelectorAll(arguments[0])];const x=l.at(-1);x.scrollIntoView({block:'center'});return x",q);w('POST',S+'/element/%s/click'%list(e.values())[0],{})
def shot(n): open('/tmp/s/wk-%s.png'%n,'wb').write(base64.b64decode(w('GET',S+'/screenshot')))
mal=1
try:
    w('POST',S+'/timeouts',{'script':110000});w('POST',S+'/window/rect',{'width':W,'height':HH});w('POST',S+'/url',{'url':'http://127.0.0.1:%d/planner-2027/'%PORT});time.sleep(1.5)
    js("if(!gate.hidden)g0.click()");js(open(ICI+'/robot.js').read())
    r=w('POST',S+'/execute/async',{'script':'const f=arguments[3];robot(!!arguments[0],arguments[1],arguments[2]).then(f,e=>f({n:0,ko:[String(e)]}))','args':[PLEIN,PART,PARTS]})
    print('WebKit',W,HH,'remplie' if PLEIN else 'vide',PART,r['n'],'gestes',len(r['ko']) and '%d PROBLEMES'%len(r['ko']) or 'ok')
    for k in r['ko']:print('  KO',k)
    mal=bool(r['ko']) or not r['n']
finally:
    try:w('DELETE',S)
    except Exception:pass
    os.killpg(x.pid,15)
sys.exit(mal)
