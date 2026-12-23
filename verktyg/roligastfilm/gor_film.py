import io,os,subprocess,sys
from PIL import Image
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=b.new_page(viewport={'width':1080,'height':1920});g.goto('file://'+os.path.abspath('film.html'));g.evaluate('document.fonts.ready');g.evaluate('R(0)');g.wait_for_timeout(500)
    if sys.argv[1]=='t':
        o=Image.new('RGB',(1920,1706))
        for i,t in enumerate([1,2.8,3.5,4.7,5.1,6.6,9.5,12]):
            g.evaluate(f'R({t})');o.paste(Image.open(io.BytesIO(g.screenshot(type='jpeg',quality=92))).resize((480,853)),(i%4*480,i//4*853))
        o.save('ark.jpg')
    else:
        F=[]
        for i in range(123):
            g.evaluate(f'R({i/12})');F.append(Image.open(io.BytesIO(g.screenshot(clip={'x':0,'y':520,'width':1080,'height':608}))).convert('RGB').resize((800,450),Image.LANCZOS))
        F[0].save('s.webp',save_all=True,append_images=F[1:],duration=[83]*122+[700],loop=0,quality=45,method=4)
        f=subprocess.Popen('ffmpeg -v error -y -f image2pipe -framerate 30 -c:v mjpeg -i - -c:v libx264 -crf 18 -preset veryfast -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 v.mp4'.split(),stdin=subprocess.PIPE)
        for i in range(390): g.evaluate(f'R({i/30})');f.stdin.write(g.screenshot(type='jpeg',quality=92))
        f.stdin.close();assert f.wait()==0
