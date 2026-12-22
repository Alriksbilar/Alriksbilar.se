"""Reklamfilmen för onsdagsbrevet (1080x1920, 19,6 s). Kör i en kopia av mappen, inte i repot.
python3 gor_film.py test  -> ark.jpg med åtta rutor att granska
python3 gor_film.py film  -> bilbrevet.mp4 med ljud"""
import io,os,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
H=Path(__file__).resolve().parent;os.chdir(H)
with sync_playwright() as p:
    k={'executable_path':'/usr/bin/google-chrome'} if os.path.exists('/usr/bin/google-chrome') else {}
    b=p.chromium.launch(args=['--no-sandbox'],**k);g=b.new_page(viewport={'width':1080,'height':1920})
    g.goto((H/'film.html').as_uri());g.evaluate('document.fonts.ready');g.evaluate('R(0)');g.wait_for_timeout(500)
    def ruta(t): g.evaluate(f'R({t})');return g.screenshot(type='jpeg',quality=92)
    if sys.argv[1:]!=['film']:
        from PIL import Image
        o=Image.new('RGB',(1920,1706))
        for i,t in enumerate([1.6,4.6,7.6,10.2,12.1,13.3,15.2,19]): o.paste(Image.open(io.BytesIO(ruta(t))).resize((480,853)),(i%4*480,i//4*853))
        o.save('ark.jpg')
    else:
        f=subprocess.Popen('ffmpeg -v error -y -f image2pipe -framerate 30 -c:v mjpeg -i - -c:v libx264 -crf 18 -preset veryfast -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 v.mp4'.split(),stdin=subprocess.PIPE)
        for i in range(588): f.stdin.write(ruta(i/30))
        f.stdin.close();assert f.wait()==0
        subprocess.check_call([sys.executable,'ljud.py'])
        subprocess.check_call('ffmpeg -v error -y -i v.mp4 -i a.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 48000 -ac 2 -c:a aac -b:a 192k -movflags +faststart bilbrevet.mp4'.split())
