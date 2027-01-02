"""Windows kurulum dosyasi: python -B -X utf8 araclar/pc/paketle.py <cikti klasoru> [commit]
Oyunu o commit'ten alir (varsayilan HEAD), istemciyi Windows'un kendi csc'siyle derler, ikisini tek exe yapar. Gereken: Pillow. Cikti depoya girmez."""
import subprocess,sys,pathlib,io,zipfile,tarfile,hashlib,tempfile,struct,os
from PIL import Image
K=pathlib.Path(__file__).resolve().parents[2]; C=pathlib.Path(sys.argv[1]).resolve(); C.mkdir(parents=True,exist_ok=True); git=lambda *a:subprocess.run(['git','-C',str(K),'-c','core.autocrlf=false',*a],check=True,stdout=subprocess.PIPE).stdout
c=git('rev-parse',sys.argv[2] if len(sys.argv)>2 else 'HEAD').decode().strip(); t=pathlib.Path(tempfile.mkdtemp()); S=('.webp','.jpg','.png','.mp3','.ogg','.m4a','.woff2')
Image.open(K/'oyun/gorsel/acilis-istanbul-pc.webp').convert('RGB').resize((1440,810),Image.LANCZOS).crop((0,45,1440,765)).save(t/'acilis.jpg',quality=88)
Image.open(K/'oyun/simge-512.png').convert('RGBA').save(t/'simge.ico',sizes=[(n,n) for n in (16,24,32,48,64,128,256)])
(t/'app.manifest').write_text('<?xml version="1.0" encoding="utf-8"?><assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1"><assemblyIdentity version="1.0.0.0" name="LegendFootballSimulator"/><trustInfo xmlns="urn:schemas-microsoft-com:asm.v2"><security><requestedPrivileges xmlns="urn:schemas-microsoft-com:asm.v3"><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo><application xmlns="urn:schemas-microsoft-com:asm.v3"><windowsSettings><dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true</dpiAware></windowsSettings></application></assembly>','utf-8')
r=subprocess.run([os.environ['WINDIR']+r'\Microsoft.NET\Framework64\v4.0.30319\csc.exe','/nologo','/codepage:65001','/target:winexe','/optimize+','/platform:anycpu',f'/out:{t/"istemci.exe"}',f'/win32icon:{t/"simge.ico"}',f'/win32manifest:{t/"app.manifest"}',f'/resource:{t/"acilis.jpg"},acilis.jpg',*('/reference:'+x for x in ('System.dll','System.Core.dll','System.Drawing.dll','System.Windows.Forms.dll','System.IO.Compression.dll','System.Web.Extensions.dll','System.Management.dll')),str(K/'araclar/pc/Istemci.cs')],stdout=subprocess.PIPE)
if r.returncode: sys.exit(r.stdout.decode('cp857','replace'))
if '--derle' in sys.argv: (C/'istemci.exe').write_bytes((t/'istemci.exe').read_bytes()); sys.exit('derlendi')
G=dict(x.split('\t')[::-1] for x in (s.split(' ',2)[2].replace('\t','\t',1) for s in git('ls-tree','-r',c,'oyun').decode().splitlines())); L=[c]; n=0
with zipfile.ZipFile(t/'p.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for m in (T:=tarfile.open(fileobj=io.BytesIO(git('archive',c,'oyun')))):
        if not m.isfile(): continue
        b=T.extractfile(m).read(); h=hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest(); assert G[m.name]==h,m.name; L.append(f'{h}\t{m.name}'); n+=1; z.writestr(m.name,b,zipfile.ZIP_STORED if m.name.endswith(S) else None)
    assert n==len(G); z.writestr('liste.txt','\n'.join(L))
p=(t/'p.zip').read_bytes(); o=C/'LegendFootballKurulum.exe'; o.write_bytes((t/'istemci.exe').read_bytes()+p+struct.pack('<q',len(p))+b'LFSPAKET'); print(o.name,round(o.stat().st_size/1e6,1),'MB',n,'dosya',c[:8])
