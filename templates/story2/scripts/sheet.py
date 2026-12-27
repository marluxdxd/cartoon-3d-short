import sys; from PIL import Image
out=sys.argv[1]; files=sys.argv[2:]
ims=[Image.open(f) for f in files]; w,h=ims[0].size; n=len(ims); cols=min(4,n); rows=(n+cols-1)//cols
s=Image.new('RGB',(w*cols,h*rows),'white')
for i,im in enumerate(ims): s.paste(im,((i%cols)*w,(i//cols)*h))
s.thumbnail((1800,1800)); s.save(out,quality=85)
