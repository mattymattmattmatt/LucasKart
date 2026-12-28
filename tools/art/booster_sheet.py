import sys,math
from booster import frame
from PIL import Image
# 48 headings of the right-hand booster, 8 across. The left one is the mirror.
px=float(sys.argv[2]);w,h=int(round(54*px)),int(round(40*px))
sheet=Image.new('RGBA',(w*8,h*6),(0,0,0,0))
for i in range(48):sheet.paste(frame(i*math.tau/48,w,h,px,3),(i%8*w,i//8*h))
sheet.save(sys.argv[1]);print(sheet.size,w,h)
