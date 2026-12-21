import hashlib,json,re,sys,shutil,os
src,out=sys.argv[1],sys.argv[2]
notes=sys.argv[3] if len(sys.argv)>3 else ''
t=open(src,'rb').read();b=re.search(rb'const BUILD="(\d{4}-\d{2}-\d{2}-\d{2})"',t).group(1).decode()
os.makedirs(out,exist_ok=True);shutil.copy(src,os.path.join(out,'index.html'))
json.dump({'build':b,'sha256':hashlib.sha256(t).hexdigest(),'shell':2,'notes':notes},open(os.path.join(out,'latest.json'),'w'))
print(b)
