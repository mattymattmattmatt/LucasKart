"""Write the classic N64 header checksum (6102/7101 boot code) so flashcart menus stop reporting "BAD CRC"."""
import sys,struct
M=0xFFFFFFFF
def checksum(d):
    a=b=c=e=f=g=0xF8CA4DDC
    for (v,) in struct.iter_unpack('>I',d[0x1000:0x101000]):
        t=(a+v)&M
        if t<a:b=(b+1)&M
        a=t;c^=v;k=v&31;r=((v<<k)|(v>>(32-k)))&M if k else v
        f=(f+r)&M
        if e>v:e^=r
        else:e^=a^v
        g=(g+(f^v))&M
    return (a^b^c)&M,(f^e^g)&M
if __name__=='__main__':
    with open(sys.argv[1],'r+b') as h:
        d=h.read(0x101000);x=checksum(d);h.seek(0x10);h.write(struct.pack('>II',*x));print('header checksum %08X %08X'%x)
