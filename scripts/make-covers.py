#!/usr/bin/env python3
"""
Draws the cover art for the sixteen built-in games and writes it as WebP:
public/thumbs/<id>.webp (400 x 300) and public/thumbs/<id>-lg.webp (800 x 600),
plus public/hero/<id>.webp (1600 x 900) and public/hero/<id>-xl.webp (2880 x 1620, sharp screens) for the games on the home page's big picture.

Each cover is a vector drawing made here from plain shapes, so it is ours, it is sharp at any size and
it can be changed by editing a number. Words stay off the covers: the cards print the game's name in
the reader's language. The hover clips keep showing the real game.

Usage: python3 scripts/make-covers.py [game-id ...]
Needs librsvg (librsvg2), cairocffi and Pillow.
"""
import ctypes as C
import math
import os
import random
import re
import sys

import cairocffi as cairo
from PIL import Image

_r = C.CDLL('librsvg-2.so.2')
_g = C.CDLL('libgobject-2.0.so.0')
_r.rsvg_handle_new_from_data.restype = C.c_void_p
_r.rsvg_handle_new_from_data.argtypes = [C.c_char_p, C.c_size_t, C.c_void_p]


class Rect(C.Structure):
    _fields_ = [(k, C.c_double) for k in ('x', 'y', 'width', 'height')]


_r.rsvg_handle_render_document.argtypes = [C.c_void_p, C.c_void_p, C.POINTER(Rect), C.c_void_p]
_r.rsvg_handle_render_document.restype = C.c_int
_g.g_object_unref.argtypes = [C.c_void_p]


def render(svg_text, w, h, mode='RGB'):
    data = svg_text.encode()
    handle = _r.rsvg_handle_new_from_data(data, len(data), None)
    if not handle:
        raise SystemExit('the drawing is not valid SVG')
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    ctx = cairo.Context(surface)
    pointer = int(cairo.ffi.cast('uintptr_t', ctx._pointer))
    ok = _r.rsvg_handle_render_document(handle, pointer, C.byref(Rect(0, 0, w, h)), None)
    _g.g_object_unref(handle)
    if not ok:
        raise SystemExit('the drawing could not be rendered')
    surface.flush()
    kind = 'BGRa' if mode == 'RGBA' else 'BGRA'  # cairo keeps color multiplied by alpha
    return Image.frombuffer('RGBA', (w, h), bytes(surface.get_data()), 'raw', kind, surface.get_stride(), 1).convert(mode)


# Short helpers: linear and radial gradients, blur, and the page around a drawing.
def lg(id,x1,y1,x2,y2,*st):
    return f'<linearGradient id="{id}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">'+_st(st)+'</linearGradient>'
def rg(id,cx,cy,r,*st):
    return f'<radialGradient id="{id}" gradientUnits="userSpaceOnUse" cx="{cx}" cy="{cy}" r="{r}">'+_st(st)+'</radialGradient>'
def _st(st):
    o=''
    for t in st:
        off,col=t[0],t[1];op=f' stop-opacity="{t[2]}"' if len(t)>2 else ''
        o+=f'<stop offset="{off}" stop-color="{col}"{op}/>'
    return o
def blur(id,s):return f'<filter id="{id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="{s}"/></filter>'
def svg(defs,body,w=800,h=600):
    return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><defs>{defs}</defs>{body}</svg>'

O='#231338'
def poly(cx,cy,r,n=6,rot=30,sy=1):
    return 'M'+'L'.join(f'{cx+r*math.cos(math.radians(rot+i*360/n)):.1f} {cy+sy*r*math.sin(math.radians(rot+i*360/n)):.1f}' for i in range(n))+'z'
def star(cx,cy,r,r2=.45):
    return 'M'+'L'.join(f'{cx+(r if i%2==0 else r*r2)*math.sin(i*math.pi/5):.1f} {cy-(r if i%2==0 else r*r2)*math.cos(i*math.pi/5):.1f}' for i in range(10))+'z'
def chess():
    d=lg('bg',0,0,800,600,(0,'#3a2114'),(.5,'#6b3f22'),(1,'#1d0f09'))+rg('sp',420,230,420,(0,'#ffcf8a',.85),(1,'#ffcf8a',0))+lg('iv',250,80,560,480,(0,'#fffdf4'),(.45,'#f3deb4'),(1,'#b98548'))+lg('eb',560,120,760,520,(0,'#6b4a3a'),(.4,'#38241c'),(1,'#120a08'))+blur('b',10)
    b='<rect width="800" height="600" fill="url(#bg)"/><rect width="800" height="600" fill="url(#sp)"/>'
    # board in perspective
    def P(u,v): # u -4..4, v 0..4
        z=1/(1+v*.33); return 400+u*190*z, 420+ (600-420)*(z-.43)/(1-.43)*1.25
    for j in range(5):
        for i in range(-5,5):
            q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)]
            b+=f'<path d="M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in q)+f'z" fill="{"#e9c48b" if (i+j)%2==0 else "#7b4723"}"/>'
    b+='<path d="M0 415h800v9H0z" fill="#2a160c"/><ellipse cx="350" cy="556" rx="200" ry="26" fill="#1a0c06" opacity=".6" filter="url(#b)"/><ellipse cx="650" cy="520" rx="120" ry="18" fill="#1a0c06" opacity=".6" filter="url(#b)"/>'
    # black king tipping
    b+='<g transform="rotate(13 650 500)" stroke="#0d0605" stroke-width="9" stroke-linejoin="round"><path d="M560 500c0-22 30-30 40-50 14-40 12-120 2-170h100c-10 50-12 130 2 170 10 20 40 28 40 50v22H560z" fill="url(#eb)"/><path d="M588 280c-24-50-30-78-20-98 40 4 60 0 84 0s44 4 84 0c10 20 4 48-20 98z" fill="url(#eb)"/><path d="M640 182v-28h-22v-22h22v-24h24v24h22v22h-22v28z" fill="#e8a93c"/><path d="M596 268h112v22H596z" fill="#e8a93c"/></g>'
    # ivory knight
    b+=f'<g stroke="{O}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"><path d="M176 556c0-30 26-44 44-58h250c20 14 46 28 46 58z" fill="url(#iv)"/><path d="M212 498c0-90 90-120 100-190-26 26-70 34-104 60-20 16-52 8-60-18-8-24 6-44 22-62 30-34 46-70 66-104 8-14 10-30 4-60 26 8 46 22 58 44 100 2 178 84 178 208 0 60-10 90-6 122z" fill="url(#iv)"/></g>'
    b+='<path d="M298 168c90 12 150 84 148 200 0 50-8 90-6 124h30c-4-32 6-62 6-122 0-124-78-206-178-208z" fill="#b98548" opacity=".55"/>'
    b+=f'<g fill="none" stroke="{O}" stroke-width="8" stroke-linecap="round"><path d="M352 184c44 26 72 72 78 124M330 222c40 20 62 54 68 98"/><path d="M176 356c10 2 20-2 26-8"/></g><path d="M250 232c14-12 34-12 44 2-12 12-32 12-44-2z" fill="{O}"/><circle cx="276" cy="230" r="5" fill="#fff"/><path d="M174 318c8-4 14 0 16 6" stroke="{O}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M230 500h236" stroke="{O}" stroke-width="8"/><path d="M196 298c18-26 36-52 50-86" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".8"/>'
    return svg(d,b)
def blocks():
    # The stack is a town: every block a room with a window, trees and tanks on the roofs
    d=lg('bg',0,0,0,600,(0,'#2f8be0'),(.55,'#8fd4f7'),(1,'#ffe9bd'))+rg('gl',630,190,330,(0,'#fff3c4',.95),(.35,'#ffe59a',.35),(1,'#ffe59a',0))+blur('b',16)
    C={'I':('#2fd3e8','#0f7fa0','#a8f6ff'),'O':('#ffc629','#c07a05','#fff0a0'),'T':('#a95cff','#5b20b8','#dcbcff'),'S':('#44d36a','#13823a','#b6ffc6'),'Z':('#ff5548','#a81a24','#ffc0b0'),'L':('#ff9430','#b34c05','#ffd9a4'),'J':('#4a78ff','#1a37b4','#b4c8ff')}
    ink='#16204a'
    def bl(x,y,s,k,room=''):
        c,dk,li=C[k];e=s*.14
        o=f'<path d="M{x} {y}h{s}v{s}h-{s}z" fill="{c}"/><path d="M{x} {y}h{s}l-{e} {e}h-{s-2*e}z" fill="{li}"/><path d="M{x} {y+s}h{s}l-{e}-{e}h-{s-2*e}z" fill="{dk}"/><path d="M{x+s} {y}v{s}l-{e}-{e}v-{s-2*e}z" fill="{dk}" opacity=".75"/><path d="M{x} {y}v{s}l{e}-{e}v-{s-2*e}z" fill="{li}" opacity=".55"/>'
        if room:
            w=s*.4;q=x+(s-w)/2;t=y+s*.27;h=s*.46;g='#ffe58a' if room=='on' else '#2b4a8f'
            o+=f'<path d="M{q} {t}h{w}v{h}h-{w}z" fill="{g}" stroke="{ink}" stroke-width="5" stroke-linejoin="round"/><path d="M{q+w/2} {t}v{h}M{q} {t+h/2}h{w}" stroke="{ink}" stroke-width="4"/>'
            if room!='on': o+=f'<path d="M{q+4} {t+4}h{w/2-6}v{h/2-6}h-{w/2-6}z" fill="#fff" opacity=".35"/>'
        return o+f'<path d="M{x} {y}h{s}v{s}h-{s}z" fill="none" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/>'
    b='<rect width="800" height="600" fill="url(#bg)"/><rect width="800" height="600" fill="url(#gl)"/><circle cx="630" cy="190" r="62" fill="#fff6d6"/>'
    for x,y,k in((90,120,1),(700,70,.8),(-10,250,.7)): b+=f'<g transform="translate({x} {y}) scale({k})" fill="#fff" opacity=".92"><circle cx="0" cy="0" r="34"/><circle cx="48" cy="-22" r="48"/><circle cx="102" cy="0" r="36"/><path d="M0 0h102v35H0z"/></g>'
    b+='<path d="M0 470c120-90 260-90 400-30s270 40 400-40v200H0z" fill="#5fae9a"/><path d="M0 520c150-50 280-20 420 0s260 0 380-40v120H0z" fill="#4d9a63"/>'
    rows=['J........O','JZ......OO','JZLL..SSOT','ZZLI.ISSTT']
    for r,row in enumerate(rows):
        for c,k in enumerate(row):
            if k!='.': b+=bl(c*80,280+r*80,80,k,'on' if (c*5+r*3)%4<2 else 'off')
    tree=lambda x,y:f'<path d="M{x} {y}v-30" stroke="{ink}" stroke-width="9"/><circle cx="{x}" cy="{y-46}" r="25" fill="#3fae5a" stroke="{ink}" stroke-width="6"/><circle cx="{x-7}" cy="{y-54}" r="9" fill="#a5eda9"/>'
    b+=tree(200,438)+tree(282,438)+tree(520,438)
    b+=f'<path d="M40 278v-62M22 236h36" stroke="{ink}" stroke-width="8" stroke-linecap="round"/><circle cx="40" cy="212" r="9" fill="#ff5548" stroke="{ink}" stroke-width="5"/>'
    b+=f'<path d="M100 358v-26M138 358v-26" stroke="{ink}" stroke-width="7"/><path d="M90 334v-36h58v36z" fill="#d98a4a" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/><path d="M84 300 119 272l35 28z" fill="#a65a2c" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/>'
    b+=f'<path d="M760 278v-70" stroke="{ink}" stroke-width="8" stroke-linecap="round"/><path d="M757 210l-52 17 52 17z" fill="#ff5548" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/>'
    # the next rooms come down, slightly turned
    b+='<path d="M262 0h262v240H262z" fill="#fff" opacity=".28" filter="url(#b)"/><g transform="rotate(-8 390 170)">'+bl(262,92,88,'T','on')+bl(350,92,88,'T','off')+bl(438,92,88,'T','on')+bl(350,180,88,'T','on')+'</g>'
    b+='<g stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"><path d="M280 10v52"/><path d="M392 0v46"/><path d="M502 6v40"/></g>'
    return svg(d,b)
def prism():
    d=lg('bg',0,0,800,600,(0,'#3b1a78'),(.5,'#5c2aa6'),(1,'#1c0c44'))+rg('gl',400,300,300,(0,'#d9a8ff',.75),(1,'#d9a8ff',0))+lg('gls',300,120,520,460,(0,'#ffffff',.95),(.5,'#c9e6ff',.55),(1,'#8ab4ff',.8))+lg('gd',0,0,0,600,(0,'#ffe7a0'),(.5,'#d99a2b'),(1,'#8a5210'))+blur('b',12)+blur('b2',5)
    b='<rect width="800" height="600" fill="url(#bg)"/><g stroke="#b994ff" stroke-width="2.5" opacity=".28" fill="none"><circle cx="400" cy="300" r="150"/><circle cx="400" cy="300" r="250"/><circle cx="400" cy="300" r="350"/><path d="M0 300h800M400 0v600M117 17l566 566M683 17 117 583"/></g><circle cx="400" cy="310" r="280" fill="url(#gl)"/>'
    b+='<g stroke-linecap="round"><path d="M-20 250 330 320" stroke="#fff" stroke-width="40" opacity=".5" filter="url(#b)"/><path d="M-20 250 330 320" stroke="#fff" stroke-width="18"/></g>'
    for (x,y,c,l) in[(690,120,'#ff4b5c','#ffc0c6'),(706,300,'#3fe07c','#c6ffd9'),(690,480,'#4d9bff','#cbe2ff')]:
        b+=f'<path d="M430 320 {x} {y}" stroke="{c}" stroke-width="44" opacity=".55" filter="url(#b)"/><path d="M430 320 {x} {y}" stroke="{c}" stroke-width="20"/><path d="M430 320 {x} {y}" stroke="{l}" stroke-width="7"/>'
        b+=f'<circle cx="{x}" cy="{y}" r="66" fill="{c}" opacity=".6" filter="url(#b)"/><path d="M{x} {y-58}l46 34v48l-46 34-46-34v-48z" fill="{c}" stroke="#1c0c44" stroke-width="9" stroke-linejoin="round"/><path d="M{x} {y-58}l46 34-46 14-46-14z" fill="{l}"/><path d="M{x} {y-10}v68l-46-34v-48z" fill="#fff" opacity=".25"/><path d="M{x-46} {y-24}l46 14 46-14M{x} {y-10}v68" stroke="#1c0c44" stroke-width="5" fill="none"/>'
    b+='<path d="M390 130 560 440H220z" fill="#fff" opacity=".5" filter="url(#b)"/><path d="M390 118 566 446H214z" fill="url(#gls)" stroke="#1c0c44" stroke-width="12" stroke-linejoin="round"/><path d="M390 118l60 250 116 78H214l176-328z" fill="#fff" opacity=".18"/><path d="M390 118l58 252 118 76M448 370 214 446" stroke="#fff" stroke-width="7" fill="none" opacity=".85"/><path d="M372 180 262 392" stroke="#fff" stroke-width="16" stroke-linecap="round"/>'
    b+='<path d="M0 0h800v600H0zM34 34v532h732V34z" fill="url(#gd)" fill-rule="evenodd"/><path d="M34 34h732v532H34z" fill="none" stroke="#4a2708" stroke-width="7"/>'+''.join(f'<circle cx="{x}" cy="{y}" r="9" fill="#fff0b8" stroke="#7a4710" stroke-width="4"/>' for x in(17,783) for y in(17,583))
    return svg(d,b)
def hexp():
    d=lg('bg',0,0,0,600,(0,'#5b1d14'),(.6,'#b8481c'),(1,'#f08a2a'))+rg('gl',400,250,360,(0,'#ffd27a',.9),(1,'#ffd27a',0))+lg('br',250,60,540,420,(0,'#fff0b0'),(.35,'#f0b83c'),(1,'#8a4f10'))+lg('st',0,440,0,600,(0,'#fff1d2'),(1,'#caa273'))+lg('cr',0,20,0,300,(0,'#ff5c4a'),(1,'#a81826'))+rg('lav',0,0,60,(0,'#fff09a'),(.6,'#ff8a1f'),(1,'#d13a0c'))+blur('b',12)
    b='<rect width="800" height="600" fill="url(#bg)"/><rect width="800" height="600" fill="url(#gl)"/>'
    b+='<g fill="#7a2a16" opacity=".55"><path d="M60 460V210h-14v-26h108v26h-14v250zM660 460V170h-14v-26h108v26h-14v290z"/></g>'
    # hexes
    R=74
    for r in range(3):
        for c in range(-1,8):
            x=c*R*1.74+(r%2)*R*.87;y=478+r*62
            lava=(r,c) in[(0,1),(1,5),(2,3),(1,0)]
            b+=f'<path d="{poly(x,y+16,R,6,30,.56)}" fill="{"#8c2408" if lava else "#8f6a42"}" stroke="#3a1a10" stroke-width="6"/><path d="{poly(x,y,R,6,30,.56)}" fill="{"#ff9a2a" if lava else "url(#st)"}" stroke="#3a1a10" stroke-width="6" stroke-linejoin="round"/>'+(f'<ellipse cx="{x}" cy="{y}" rx="34" ry="16" fill="#fff09a"/>' if lava else '')
    # spear
    b+='<g transform="rotate(14 620 300)" stroke="#2a0f12" stroke-width="9" stroke-linejoin="round"><path d="M610 130h20v440h-20z" fill="#8a4a22"/><path d="M620 0l38 90-38 50-38-50z" fill="#eef2ff"/><path d="M604 132h32v22h-32z" fill="url(#br)"/></g>'
    # crest
    b+='<path d="M214 210C170 60 300 6 420 14c130 8 200 90 196 220-10-60-40-90-70-104 6 30 2 50-6 60-20-60-60-86-140-88-70 0-130 24-150 128-6-14-10-30-8-50-14 8-24 20-28 30z" fill="url(#cr)" stroke="#2a0f12" stroke-width="11" stroke-linejoin="round"/><g stroke="#7a0f1c" stroke-width="7" fill="none" stroke-linecap="round"><path d="M260 120c10-24 30-44 50-54M340 90c10-20 24-36 44-46M430 86c6-20 14-34 24-42M508 110c10-14 18-24 30-30"/></g>'
    # shoulders
    b+='<path d="M190 560c10-90 70-126 210-126s200 36 210 126z" fill="#a81826" stroke="#2a0f12" stroke-width="11"/>'
    # corinthian helmet
    b+='<path d="M256 250c0-100 56-158 146-158s146 58 146 158v110c0 60-20 110-60 140l-34-10-12-126c-2-20-14-30-38-30s-36 10-38 30l-14 126-34 10c-40-30-62-80-62-140z" fill="url(#br)" stroke="#2a0f12" stroke-width="12" stroke-linejoin="round"/>'
    b+='<path d="M366 364c2-20 14-30 38-30s36 10 38 30l12 126-20 40h-64l-18-40z" fill="#1c0a0e"/><path d="M286 262c36-24 74-20 96 14-10 34-70 44-96 4zM520 262c-36-24-74-20-96 14 10 34 70 44 96 4z" fill="#1c0a0e" stroke="#2a0f12" stroke-width="8" stroke-linejoin="round"/><path d="M382 200h42l-8 170h-26z" fill="url(#br)" stroke="#2a0f12" stroke-width="8" stroke-linejoin="round"/>'
    b+='<g fill="#fff"><path d="M318 272l38 6-18 12-22-6zM488 272l-38 6 18 12 22-6z"/></g><path d="M282 220c6-50 32-84 74-98-18 32-26 62-28 92z" fill="#fff" opacity=".6"/><path d="M262 216c90-30 190-30 280 0" stroke="#8a4f10" stroke-width="8" fill="none"/>'
    # shield
    b+='<g transform="translate(166 430)"><circle r="128" fill="url(#br)" stroke="#2a0f12" stroke-width="12"/><circle r="128" fill="#d9942a" stroke="#2a0f12" stroke-width="12"/><circle r="100" fill="#b8202c" stroke="#2a0f12" stroke-width="8"/><path d="'+poly(0,0,66,6,30)+'" fill="none" stroke="#ffd76b" stroke-width="16" stroke-linejoin="round"/><circle r="22" fill="#ffd76b" stroke="#2a0f12" stroke-width="7"/><path d="M-84-40a94 94 0 0 1 70-52" stroke="#fff" stroke-width="12" stroke-linecap="round" fill="none" opacity=".6"/></g>'
    return svg(d,b)

def touge():
    d=lg('s',0,0,0,430,(0,'#3a1d6e'),(.45,'#c2417c'),(.8,'#ff8a5c'),(1,'#ffd08a'))+rg('sun',400,300,190,(0,'#fff6cf'),(.55,'#ffd76b'),(1,'#ff9d4d'))+lg('road',0,400,0,600,(0,'#4b3a63'),(1,'#241b38'))+lg('body',0,250,0,430,(0,'#ffffff'),(.55,'#eef0fb'),(1,'#b9b7d6'))+lg('glass',0,215,0,300,(0,'#2b2450'),(1,'#6a5aa8'))+blur('b',14)+blur('b2',5)+lg('beam',600,0,800,0,(0,'#fff4c0',.9),(1,'#fff4c0',0))
    b='<rect width="800" height="600" fill="url(#s)"/><!--solo--><circle cx="400" cy="285" r="230" fill="#ffb45e" opacity=".45" filter="url(#b)"/><circle cx="400" cy="285" r="165" fill="url(#sun)"/><!--/solo-->'
    b+='<path d="M0 330 90 235l60 45 95-120 105 130 70-60 100 105 90-140 110 125 80-60v220H0z" fill="#7c2f78" opacity=".75"/><path d="M0 385 120 290l90 60 110-70 130 80 120-85 130 80 100-55v140H0z" fill="#4c2266"/>'
    random.seed(4)
    for x,s in[(30,1.25),(92,.95),(690,1.0),(742,1.35),(150,.7),(640,.7)]:
        y=425
        c=['#d8483b','#f0803c','#1f4a4d'][int(x)%3]; c2=['#a92f3a','#c95a2e','#163538'][int(x)%3]
        b+=f'<g transform="translate({x} {y}) scale({s})"><path d="M-6 0h12v-40h-12z" fill="#3a1f33"/><path d="M0-190-46-100h20l-34 70H60L26-100h20z" fill="{c}"/><path d="M0-190 46-100H26l34 70H0z" fill="{c2}"/></g>'
    b+='<path d="M0 415h800v400H0z" fill="url(#road)"/><path d="M0 408h800v12H0z" fill="#e8e4f4"/><path d="M0 420h800v10H0z" fill="#8d86a8"/>'
    b+=''.join(f'<path d="M{x} 420h12v26h-12z" fill="#6c6488"/>' for x in range(20,800,110))
    b+='<g fill="#ffd76b">'+''.join(f'<path d="M{x} 548h110l-16 14H{x-16}z"/>' for x in(40,260,480,700))+'</g>'
    b+='<!--fg-->'
    # smoke
    b+='<g fill="#fff" opacity=".35" filter="url(#b)"><circle cx="150" cy="470" r="80"/><circle cx="60" cy="430" r="80"/><circle cx="230" cy="490" r="55"/></g>'
    b+='<g fill="#f7eefc">'+''.join(f'<circle cx="{x}" cy="{y}" r="{r}" opacity="{o}"/>' for x,y,r,o in[(60,470,58,.55),(110,430,44,.6),(150,488,52,.8),(205,455,34,.8),(218,500,30,.95),(20,410,40,.4)])+'</g>'
    # car
    b+='<g transform="rotate(-7 430 420) translate(0 6)">'
    b+='<ellipse cx="430" cy="505" rx="270" ry="20" fill="#120b22" opacity=".55" filter="url(#b2)"/>'
    b+='<path d="M170 440c-4-40 8-62 40-70l64-14c36-52 72-84 116-88h96c40 2 74 38 108 84l80 16c30 8 42 30 42 62v24c0 10-6 16-16 16H190c-12 0-19-10-20-30z" fill="url(#body)" stroke="#2a1c44" stroke-width="8" stroke-linejoin="round"/>'
    b+='<path d="M172 432h542v22c0 10-6 16-14 16H190c-12 0-17-14-18-38z" fill="#1f1830"/>'
    b+='<path d="M298 354c26-38 56-62 92-65h28v65z" fill="url(#glass)"/><path d="M434 289h48c34 3 60 30 84 65H434z" fill="url(#glass)"/>'
    b+='<path d="M330 350l44-54h26l-46 54z" fill="#fff" opacity=".35"/><path d="M470 350l28-58 18 10-22 48z" fill="#fff" opacity=".28"/>'
    b+='<path d="M180 402h530" stroke="#2a1c44" stroke-width="7"/><path d="M426 356v74" stroke="#a09cc4" stroke-width="4"/><path d="M448 378h26" stroke="#2a1c44" stroke-width="6" stroke-linecap="round"/>'
    b+='<path d="M650 350l12-30h34l8 40z" fill="#eef0fb" stroke="#2a1c44" stroke-width="7" stroke-linejoin="round"/><path d="M686 326h16l6 28h-18z" fill="#ffe98a"/>'
    b+='<path d="M180 384h34v16h-36z" fill="#ff4d4d"/><path d="M150 338h86l-12 14h-68z" fill="#2a1c44"/><path d="M182 350h10v24h-10z" fill="#2a1c44"/>'
    for cx in(272,606):
        b+=f'<path d="M{cx-66} 462a66 66 0 0 1 132 0z" fill="#1a1328"/><circle cx="{cx}" cy="462" r="53" fill="#15101f"/><circle cx="{cx}" cy="462" r="34" fill="#d9d7ea"/><g stroke="#6b6590" stroke-width="7">'+''.join(f'<path d="M{cx} 462L{cx+30*math.cos(a):.1f} {462+30*math.sin(a):.1f}"/>' for a in[i*math.pi/4+.3 for i in range(8)])+f'</g><circle cx="{cx}" cy="462" r="9" fill="#ffd76b"/>'
    b+='<path d="M700 330 L1000 250 L1000 460 Z" fill="url(#beam)" opacity=".75"/>'
    b+='</g>'
    b+='<g stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"><path d="M20 250h120"/><path d="M0 300h80"/><path d="M60 350h90"/></g>'
    return svg(d,b)
def knight():
    d=lg('s',0,0,0,600,(0,'#1f1246'),(.55,'#7a2f73'),(1,'#e0705a'))+lg('st',250,100,560,420,(0,'#ffffff'),(.4,'#cfd6e8'),(1,'#6d7596'))+lg('st2',250,300,600,600,(0,'#aeb7d2'),(1,'#525a7d'))+lg('sh',90,300,330,600,(0,'#e8463c'),(1,'#8f1d2c'))+lg('g',0,0,0,600,(0,'#ffe08a'),(1,'#d98e1c'))+blur('b',18)+blur('b2',6)+lg('sw',600,40,700,40,(0,'#ffffff'),(.5,'#cfd8ee'),(1,'#8f9cc2'))
    b='<rect width="800" height="600" fill="url(#s)"/><!--solo--><circle cx="600" cy="150" r="130" fill="#ffd9a0" opacity=".35" filter="url(#b)"/><circle cx="600" cy="150" r="92" fill="#ffe9bd"/><g fill="#f3cf95"><circle cx="575" cy="130" r="14"/><circle cx="630" cy="170" r="20"/><circle cx="610" cy="110" r="8"/></g><!--/solo-->'
    b+='<g fill="#4a1f5c"><path d="M0 330h70v-60h20v20h20v-20h20v20h20v-20h20v60h70v270H0z"/><path d="M560 380h50v-90h16v18h18v-18h18v18h18v-18h18v18h18v-18h16v90h68v220H560z"/></g><g fill="#ffc766"><path d="M90 340h16v34H90zM640 340h16v34h-16zM690 390h14v30h-14z"/></g>'
    b+='<path d="M0 470h800v330H0z" fill="#2c1442"/>'
    b+='<!--fg-->'
    # sword
    b+='<g transform="rotate(24 640 330)"><path d="M612 60 640 10l28 50v300h-56z" fill="url(#sw)" stroke="#231338" stroke-width="9" stroke-linejoin="round"/><path d="M640 30v330" stroke="#8f9cc2" stroke-width="7"/><path d="M566 356h148v30H566z" fill="url(#g)" stroke="#231338" stroke-width="9" stroke-linejoin="round"/><path d="M624 386h32v90h-32z" fill="#7a2f2a" stroke="#231338" stroke-width="9"/><circle cx="640" cy="488" r="20" fill="url(#g)" stroke="#231338" stroke-width="9"/></g>'
    # cape + body
    b+='<path d="M250 420c-60 50-90 110-100 190h520c-10-80-50-150-120-190z" fill="#a8202f" stroke="#231338" stroke-width="10"/><path d="M151 604h518v200H151z" fill="#a8202f"/>'
    b+='<path d="M262 440c40-34 230-34 280 0 40 28 62 90 66 170H196c4-80 26-142 66-170z" fill="url(#st2)" stroke="#231338" stroke-width="10"/><path d="M196 604h412v200H196z" fill="url(#st2)"/>'
    b+='<path d="M200 520c0-56 30-92 74-92s66 40 60 84c-40-10-90-8-134 8z" fill="url(#st)" stroke="#231338" stroke-width="10"/><path d="M604 520c0-56-30-92-74-92s-66 40-60 84c40-10 90-8 134 8z" fill="url(#st)" stroke="#231338" stroke-width="10"/>'
    b+='<path d="M560 500c30-30 60-34 84-16l16 40-56 40z" fill="url(#st2)" stroke="#231338" stroke-width="9"/>'
    # plume
    b+='<path d="M392 120c-20-70-110-104-196-70 46 6 60 26 58 44-44-10-88 14-104 64 36-18 66-10 78 6-30 14-44 46-36 84 30-40 96-60 160-54z" fill="#e8463c" stroke="#231338" stroke-width="10" stroke-linejoin="round"/><path d="M380 130c-40-44-90-58-130-52 40 16 60 40 66 74z" fill="#ff8a5c"/>'
    # helmet
    b+='<path d="M270 250c0-92 52-150 134-150s132 58 132 150l-8 130c-30 40-70 60-124 60s-98-20-126-60z" fill="url(#st)" stroke="#231338" stroke-width="11" stroke-linejoin="round"/>'
    b+='<path d="M404 100v340" stroke="#8f98ba" stroke-width="10"/><path d="M286 238h250v56l-104 14-14 40h-28l-12-40-92-14z" fill="#1b0f2c" stroke="#231338" stroke-width="8" stroke-linejoin="round"/>'
    b+='<g fill="#ffd45e"><path d="M326 262h46v14l-46-4zM440 262h54v10l-54 4z"/></g><g fill="#ffd45e" opacity=".5" filter="url(#b2)"><path d="M320 254h58v28h-58zM434 254h66v28h-66z"/></g>'
    b+='<g fill="#4b5274">'+''.join(f'<circle cx="{x}" cy="{y}" r="7"/>' for x in(340,366,444,470) for y in(352,378,404))+'</g><path d="M300 150c14-24 36-36 62-40-24 26-38 60-42 100h-30c0-22 2-42 10-60z" fill="#fff" opacity=".7"/>'
    # shield
    b+='<g transform="rotate(-8 200 440)"><path d="M70 300c60 4 100-10 134-34 34 24 74 38 134 34 6 150-34 250-134 312C104 550 64 450 70 300z" fill="url(#g)" stroke="#231338" stroke-width="11" stroke-linejoin="round"/><path d="M94 322c46 0 80-12 110-30 30 18 64 30 110 30 2 124-32 204-110 260-78-56-112-136-110-260z" fill="url(#sh)"/><path d="M186 300h36v80h70v36h-70v130l-18 16-18-16V416h-70v-36h70z" fill="url(#g)"/><path d="M94 322c46 0 80-12 110-30v290C126 526 92 446 94 322z" fill="#fff" opacity=".14"/></g>'
    b+='<g fill="#ffb45e">'+''.join(f'<circle cx="{x}" cy="{y}" r="{r}" opacity=".9"/>' for x,y,r in[(720,330,5),(690,270,4),(745,240,6),(60,250,5),(120,210,4),(30,180,6),(560,60,4),(700,440,5)])+'</g>'
    return svg(d,b)
def draw():
    d=lg('s',0,0,0,600,(0,'#6cc3f5'),(.7,'#d9f1fb'),(1,'#f6edcf'))+rg('egg',360,330,170,(0,'#ffffff'),(.6,'#fff1d6'),(1,'#e8bd86'))+lg('pen',0,0,0,90,(0,'#4b74ff'),(.5,'#2446d8'),(1,'#14278c'))+lg('ink',0,0,0,60,(0,'#5a82ff'),(1,'#1d38bd'))+blur('b',10)+lg('hill',0,430,0,600,(0,'#9ad55c'),(1,'#4f9e3c'))
    b='<rect width="800" height="600" fill="url(#s)"/><g stroke="#fff" stroke-width="2" opacity=".35">'+''.join(f'<path d="M{x} 0v600"/>' for x in range(0,800,50))+''.join(f'<path d="M0 {y}h800"/>' for y in range(0,600,50))+'</g>'
    b+='<g fill="#fff" stroke="#2a3a66" stroke-width="6"><path d="M40 170c-6-34 34-50 54-30 12-40 78-40 86 0 34-14 60 14 46 42H50c-6-2-9-6-10-12z"/><path d="M560 130c-4-26 28-38 44-22 10-32 60-32 68 0 28-10 48 12 36 34H568c-5-2-7-6-8-12z"/></g>'
    b+='<path d="M0 470c130-50 260-30 400-10s280 10 400-30v170H0z" fill="url(#hill)" stroke="#2a3a66" stroke-width="7"/>'
    b+='<path d="M210 480h300v44H210z" fill="#a9713f" stroke="#2a2348" stroke-width="9" stroke-linejoin="round"/><path d="M210 480h300v16H210z" fill="#7cc24a" stroke="#2a2348" stroke-width="7"/>'
    b+='<ellipse cx="360" cy="482" rx="110" ry="12" fill="#1c2b2b" opacity=".35"/>'
    b+='<path d="M360 226c70 0 116 90 116 154s-48 104-116 104-116-40-116-104 46-154 116-154z" fill="url(#egg)" stroke="#2a2348" stroke-width="10"/>'
    # face: worried
    b+='<g><ellipse cx="318" cy="350" rx="28" ry="34" fill="#fff" stroke="#2a2348" stroke-width="7"/><ellipse cx="400" cy="350" rx="28" ry="34" fill="#fff" stroke="#2a2348" stroke-width="7"/><circle cx="328" cy="336" r="12" fill="#2a2348"/><circle cx="410" cy="336" r="12" fill="#2a2348"/><path d="M288 306c12-14 30-20 46-18M432 304c-12-14-30-18-46-16" fill="none" stroke="#2a2348" stroke-width="9" stroke-linecap="round"/><path d="M330 428c10-26 50-26 60 0z" fill="#8c2340" stroke="#2a2348" stroke-width="8" stroke-linejoin="round"/></g><path d="M452 300c14 18 14 34 0 38-14-4-14-20 0-38z" fill="#6cc3f5" stroke="#2a2348" stroke-width="5"/>'
    # inked hammer line falling
    b+='<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M96 330 C170 190 250 150 330 140 S 500 130 560 220" stroke="#16207a" stroke-width="58"/><path d="M96 330 C170 190 250 150 330 140 S 500 130 560 220" stroke="#3558ef" stroke-width="42"/><path d="M104 312 C176 184 252 142 330 130 S 480 122 540 186" stroke="#8ea6ff" stroke-width="9"/></g>'
    # pen
    b+='<g transform="translate(556 226) rotate(-42)"><path d="M0 0 44-30v60z" fill="#ffe2bd" stroke="#16163a" stroke-width="9" stroke-linejoin="round"/><path d="M-4 0 18-14v28z" fill="#1d38bd"/><path d="M44-44h190v88H44z" fill="url(#pen)" stroke="#16163a" stroke-width="9" stroke-linejoin="round" transform="translate(0 0)"/><path d="M44-44h190v88H44z" fill="#3558ef" stroke="#16163a" stroke-width="9" stroke-linejoin="round"/><path d="M50-30h180v16H50z" fill="#9db2ff"/><path d="M50 20h180v18H50z" fill="#1d38bd"/><path d="M160-44h30v88h-30z" fill="#ffd24a" stroke="#16163a" stroke-width="7"/><path d="M234-34h60a30 34 0 0 1 0 68h-60z" fill="#ff5a4d" stroke="#16163a" stroke-width="9"/></g>'
    b+='<g stroke="#2a2348" stroke-width="8" stroke-linecap="round"><path d="M200 250l-26-20"/><path d="M182 292l-34-6"/><path d="M520 300l30-10"/><path d="M510 340l34 6"/></g>'
    return svg(d,b)
def grid():
    d=lg('s',0,0,0,360,(0,'#071233'),(1,'#1d3f8f'))+lg('f',0,360,0,600,(0,'#2fae55'),(1,'#0f6b35'))+rg('hel',430,190,260,(0,'#ff8a5c'),(.35,'#ee3b30'),(1,'#8c1424'))+lg('ball',0,0,0,130,(0,'#d9803d'),(1,'#7d3a17'))+blur('b',22)+blur('b2',8)+lg('jer',0,400,0,620,(0,'#ee3b30'),(1,'#8c1424'))
    random.seed(2)
    b='<rect width="800" height="600" fill="url(#s)"/>'
    cols=['#ee3b30','#ffd24a','#fff','#5f8dff','#9fb4e8']
    b+='<g opacity=".75">'+''.join(f'<circle cx="{x+random.randint(-4,4)}" cy="{y+random.randint(-3,3)}" r="7" fill="{random.choice(cols)}" opacity="{.35+.5*random.random():.2f}"/>' for y in range(205,350,17) for x in range(0,810,18))+'</g>'
    b+='<path d="M0 350h800v20H0z" fill="#ffd24a"/><path d="M0 370h800v230H0z" fill="url(#f)"/><g fill="#fff" opacity=".85"><path d="M60 370h12L-60 600h-24zM260 370h12L200 600h-24zM530 370h12L640 600h-24zM730 370h12L900 600h-24z"/></g>'
    for x in(110,690):
        b+=f'<circle cx="{x}" cy="80" r="110" fill="#cfe2ff" opacity=".45" filter="url(#b)"/><path d="M{x-5} 120h10v120h-10z" fill="#0b1a44"/><path d="M{x-70} 40h140v80H{x-70}z" fill="#0b1a44"/>'+''.join(f'<circle cx="{x-48+i*32}" cy="{62+j*36}" r="12" fill="#fffbe0"/>' for i in range(4) for j in range(2))
    # shoulders
    b+='<path d="M170 610c10-110 70-160 170-170h170c90 10 140 60 150 170z" fill="url(#jer)" stroke="#1a0b1e" stroke-width="11"/><path d="M196 610c4-60 24-100 64-126l30 126zM640 610c-6-60-24-96-60-120l-34 120z" fill="#fff" stroke="#1a0b1e" stroke-width="8"/>'
    b+='<g transform="translate(380 512)"><path d="M0 0h70v24L36 92H4l34-66H0z" fill="#fff" stroke="#1a0b1e" stroke-width="8" stroke-linejoin="round"/></g>'
    # helmet, facing right
    b+='<path d="M236 300c-8-140 70-220 190-220 116 0 190 76 190 176l-2 34H470l-20 40 22 76c-60 40-150 36-196-10-26-26-38-60-40-96z" fill="url(#hel)" stroke="#1a0b1e" stroke-width="12" stroke-linejoin="round"/>'
    b+='<path d="M330 104c60-28 150-20 200 24l-14 30C470 122 400 112 340 132z" fill="#fff" stroke="#1a0b1e" stroke-width="7"/><path d="M276 200c16-46 44-72 78-86-16 32-26 62-28 100z" fill="#fff" opacity=".45"/>'
    b+='<path d="M330 236l84-60-20 52h48l-92 78 24-58h-48z" fill="#ffd24a" stroke="#1a0b1e" stroke-width="9" stroke-linejoin="round"/>'
    b+='<circle cx="330" cy="352" r="22" fill="#5b0f1c" stroke="#1a0b1e" stroke-width="8"/>'
    b+='<path d="M470 296h140l-10 70-70 50-58-10z" fill="#3a1b26"/><path d="M500 318h72" stroke="#ffcf9f" stroke-width="22"/><circle cx="548" cy="318" r="9" fill="#1a0b1e"/>'
    b+='<g fill="none" stroke="#1a0b1e" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"><path d="M452 340h170c22 0 30 14 28 34l-10 50c-4 20-20 30-44 28l-124-14"/><path d="M462 392h176"/><path d="M584 340v104"/></g><g fill="none" stroke="#e9eefc" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M452 340h170c22 0 30 14 28 34l-10 50c-4 20-20 30-44 28l-124-14"/><path d="M462 392h176"/><path d="M584 340v104"/></g>'
    # ball
    b+='<g transform="translate(120 452) rotate(-28)"><path d="M-160-6c-60-10-90 10-120 6 30 14 40 26 110 18z" fill="#ffd24a" opacity=".0"/><path d="M-112 0C-70-74 70-74 112 0 70 74-70 74-112 0z" fill="url(#ball)" stroke="#1a0b1e" stroke-width="11" transform="translate(0 0)"/><path d="M-112 0C-70-74 70-74 112 0 70 74-70 74-112 0z" fill="#b8602a" stroke="#1a0b1e" stroke-width="11"/><path d="M-80-28C-40-56 40-56 80-28 40-40-40-40-80-28z" fill="#f0a566"/><path d="M-84-32c10 20 10 44 0 64M84-32c-10 20-10 44 0 64" stroke="#fff" stroke-width="11" fill="none"/><path d="M-40 0h80M-24-14v28M0-14v28M24-14v28" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g>'
    return svg(d,b)

def burst(cx,cy,r,k,n,c,sw=10):
    p='L'.join(f'{cx+(r if i%2==0 else r*k)*math.sin(i*math.pi/n):.1f} {cy-(r if i%2==0 else r*k)*math.cos(i*math.pi/n):.1f}' for i in range(2*n))
    return f'<path d="M{p}z" fill="{c}"'+(f' stroke="#150a26" stroke-width="{sw}" stroke-linejoin="round"' if sw else '')+'/>'
def dungeon():
    d=lg('bg',0,0,0,600,(0,'#2b2140'),(1,'#140d22'))+rg('t',610,250,300,(0,'#ffb347',.95),(.5,'#ff7a2f',.35),(1,'#ff7a2f',0))+lg('st',250,150,520,420,(0,'#ffffff'),(.45,'#c9d3e6'),(1,'#66718f'))+lg('dr',540,140,700,440,(0,'#fff6c8'),(1,'#ffb347'))+lg('sp',0,440,0,560,(0,'#f2f5ff'),(1,'#7a86a8'))+blur('b',14)
    random.seed(7);b='<rect width="800" height="600" fill="url(#bg)"/>'
    for r in range(-4,8):
        for c in range(-1,8):
            x=c*120+(r%2)*60;y=r*66
            b+=f'<path d="M{x+3} {y+3}h114v60h-114z" fill="{random.choice(["#3a2d55","#352950","#40325e","#30254a"])}"/>'
    b+='<rect width="800" height="600" fill="url(#t)"/>'
    b+='<path d="M516 470V250a94 94 0 0 1 188 0v220z" fill="#5a4a7a" stroke="#120a1e" stroke-width="12"/><path d="M542 470V252a68 68 0 0 1 136 0v218z" fill="url(#dr)"/><path d="M542 470V252a68 68 0 0 1 136 0v218z" fill="#fff" opacity=".35" filter="url(#b)"/><path d="M610 230l14 30 33 4-24 22 6 33-29-16-29 16 6-33-24-22 33-4z" fill="#ff8a1f"/>'
    b+='<path d="M0 470h800v330H0z" fill="#51406f"/><path d="M0 470h800v16H0z" fill="#8a72b8"/><g stroke="#120a1e" stroke-width="7"><path d="M0 470h800"/><path d="M130 486v54M330 486v54M560 486v54M720 486v54M0 540h800M60 540v70M230 540v70M450 540v70M640 540v70M0 610h800"/></g>'
    b+='<!--fg-->'
    # spikes popping behind him
    b+='<g fill="url(#sp)" stroke="#120a1e" stroke-width="9" stroke-linejoin="round">'+''.join(f'<path d="M{x} 474l30-{h} 30 {h}z"/>' for x,h in[(-14,110),(44,150),(102,120),(160,96)])+'</g><g fill="#d8434a">'+''.join(f'<path d="M{x+30} {474-h}l-9 30q9 10 18 0z"/>' for x,h in[(44,150),(102,120)])+'</g>'
    # hero running, scared
    b+='<g transform="translate(20 -6)"><ellipse cx="350" cy="492" rx="120" ry="12" fill="#0c0616" opacity=".6"/>'
    b+='<path d="M232 336c-60-10-96 14-126 60 34-8 54 0 66 14-22 4-36 16-44 36 50-14 90-14 128-20z" fill="#d8353f" stroke="#120a1e" stroke-width="10" stroke-linejoin="round"/>'
    b+='<g stroke="#120a1e" stroke-width="10" stroke-linejoin="round"><path d="M300 420l-60 30-20 40h60l12-24 50-20z" fill="#4b5472"/><path d="M380 420l54 20 34-22 24 30-58 44-84-36z" fill="#4b5472"/><path d="M270 340c30-20 110-20 140 0l10 90c-40 24-120 24-160 0z" fill="#c8782f"/><path d="M262 400c50 18 110 18 158 0l2 26c-50 18-114 18-162 0z" fill="#5a2f18"/><path d="M410 356l70-30 26 30-76 50z" fill="#c9d3e6"/><circle cx="500" cy="334" r="24" fill="#e7edfa"/></g>'
    b+='<path d="M214 250c0-96 56-146 134-146s136 50 136 146v60c-30 34-76 50-136 50s-106-16-134-50z" fill="url(#st)" stroke="#120a1e" stroke-width="12" stroke-linejoin="round"/><path d="M330 104c-10-50-60-66-104-44 26 8 38 24 38 46-24 0-40 10-48 28 40-14 80-20 114-30z" fill="#d8353f" stroke="#120a1e" stroke-width="10" stroke-linejoin="round"/>'
    b+='<path d="M286 214h198v70c-20 20-44 28-72 28h-90c-24 0-36-14-36-36z" fill="#1a1028" stroke="#120a1e" stroke-width="9" stroke-linejoin="round"/><circle cx="352" cy="258" r="32" fill="#fff"/><circle cx="436" cy="258" r="32" fill="#fff"/><circle cx="342" cy="262" r="12" fill="#120a1e"/><circle cx="426" cy="262" r="12" fill="#120a1e"/><path d="M322 220l50-10M416 210l50 14" stroke="#e7edfa" stroke-width="9" stroke-linecap="round"/><path d="M240 200c8-36 28-58 58-70-14 24-20 46-22 72z" fill="#fff" opacity=".7"/></g>'
    b+='<g fill="#6cc3f5" stroke="#120a1e" stroke-width="5"><path d="M226 180c-22-6-34-20-34-34 16 0 32 14 34 34zM196 236c-22 2-36-6-42-18 16-6 34 2 42 18z"/></g>'
    b+='<g stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"><path d="M60 270h90"/><path d="M30 320h70"/></g>'
    return svg(d,b)
def swarm():
    d=lg('bg',0,0,0,600,(0,'#1fa3a3'),(.5,'#0f5f74'),(1,'#062537'))+lg('sub',250,190,250,430,(0,'#ffe27a'),(.5,'#ffb21f'),(1,'#c76a08'))+lg('bm',520,300,800,300,(0,'#fff6bf',.95),(1,'#fff6bf',0))+blur('b',10)+rg('gl',300,300,260,(0,'#9ff5e4',.5),(1,'#9ff5e4',0))
    b='<rect width="800" height="600" fill="url(#bg)"/><g fill="#d6fff6" opacity=".14"><path d="M80-20h90L20 600h-160zM300-20h70L240 600H120zM560-20h110L560 600H420z"/></g><rect width="800" height="600" fill="url(#gl)"/>'
    b+='<path d="M0 560c80-40 160-20 220 0s180 20 260-10 220-30 320 10v300H0z" fill="#083244"/>'
    def coral(x,y,s,c,c2):
        return f'<g transform="translate({x} {y}) scale({s})" fill="none" stroke-linecap="round"><g stroke="{c2}" stroke-width="30"><path d="M0 0V-90M0-40C-50-50-60-80-60-130M0-60C50-70 60-100 56-150M-52-90C-90-100-94-120-94-150"/></g><g stroke="{c}" stroke-width="18"><path d="M0 0V-90M0-40C-50-50-60-80-60-130M0-60C50-70 60-100 56-150M-52-90C-90-100-94-120-94-150"/></g></g>'
    b+=coral(90,600,1.0,'#ff7aa8','#7a1748')+coral(730,610,1.1,'#ff9a4a','#8a3210')
    b+='<!--fg-->'
    # beam
    b+='<path d="M520 290 830 120v380z" fill="url(#bm)"/>'
    def jelly(x,y,s,c,c2,rot=0):
        t=''.join(f'<path d="M{i} 20q-10 24 2 46t-2 46" stroke="{c}" stroke-width="11" fill="none" stroke-linecap="round"/>' for i in(-40,-14,14,40))
        t2=''.join(f'<path d="M{i} 20q-10 24 2 46t-2 46" stroke="#062537" stroke-width="22" fill="none" stroke-linecap="round"/>' for i in(-40,-14,14,40))
        return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{t2}{t}<path d="M-66 22c-8-70 26-104 66-104s74 34 66 104c-14 12-28 12-40 0-10 12-22 12-26 0-6 12-20 12-26 0-12 12-28 12-40 0z" fill="{c}" stroke="#062537" stroke-width="11" stroke-linejoin="round"/><path d="M-44-10c0-30 14-46 34-50" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/><circle cx="-18" cy="-6" r="13" fill="#fff"/><circle cx="24" cy="-6" r="13" fill="#fff"/><circle cx="-23" cy="-3" r="7" fill="#062537"/><circle cx="19" cy="-3" r="7" fill="#062537"/><path d="M-34-26l24 10M42-26l-26 10" stroke="#062537" stroke-width="7" stroke-linecap="round"/></g>'
    b+=jelly(690,110,.95,'#ff5fa2','',12)+jelly(706,300,1.1,'#ff6b57','',8)+jelly(660,470,.9,'#c56bff','',-10)+jelly(500,90,.7,'#ff5fa2','',20)+jelly(110,110,.72,'#c56bff','',-16)+jelly(300,520,.68,'#ff6b57','',-6)
    # sub
    b+='<g stroke="#062537" stroke-width="12" stroke-linejoin="round"><path d="M96 262l-54-40v170l54-42z" fill="#e2432f"/><path d="M250 200l16-56h100l20 56z" fill="url(#sub)"/><path d="M320 144v-40h50" fill="none" stroke-width="24"/><path d="M320 150v-46h48" fill="none" stroke="#ffb21f" stroke-width="9"/><path d="M90 306c0-70 70-110 190-110h70c110 0 180 44 180 110s-70 110-180 110h-70c-120 0-190-40-190-110z" fill="url(#sub)"/><path d="M200 408l-30 60h70l50-54z" fill="#e2432f"/><path d="M516 262h40v88h-40z" fill="#dfe7f0"/></g>'
    b+='<path d="M130 270c30-40 90-54 170-52" stroke="#fff" stroke-width="13" stroke-linecap="round" fill="none" opacity=".7"/><path d="M104 340c40 50 110 62 190 62 100 0 190-10 226-70" stroke="#8a4306" stroke-width="10" fill="none" opacity=".6"/>'
    for x,r in((220,38),(330,46),(444,38)):
        b+=f'<circle cx="{x}" cy="306" r="{r}" fill="#e2432f" stroke="#062537" stroke-width="10"/><circle cx="{x}" cy="306" r="{r-13}" fill="#bff7ff" stroke="#062537" stroke-width="7"/><path d="M{x-14} 300a18 18 0 0 1 16-14" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>'
    b+='<g fill="none" stroke="#d6fff6" stroke-width="6" opacity=".8">'+''.join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x,y,r in[(40,180,16),(66,130,10),(30,90,7),(420,120,12),(446,80,8),(580,560,12)])+'</g>'
    return svg(d,b)
def tennis():
    d=lg('bg',0,0,0,330,(0,'#0c1547'),(1,'#5b2f9e'))+lg('ct',0,340,0,600,(0,'#2c83e0'),(1,'#1250a0'))+rg('bl',520,220,110,(0,'#f8ff9a'),(.6,'#d8ee35'),(1,'#8fae12'))+blur('b',20)+blur('b2',8)+lg('fr',100,60,400,460,(0,'#ff7a4d'),(1,'#c21c3c'))
    random.seed(9);b='<rect width="800" height="600" fill="url(#bg)"/>'
    b+=''.join(f'<circle cx="{x+random.randint(-4,4)}" cy="{y+random.randint(-3,3)}" r="7" fill="{random.choice(["#ff6b5e","#ffd24a","#fff","#7fa8ff","#c58bff"])}" opacity="{.25+.5*random.random():.2f}"/>' for y in range(190,325,17) for x in range(0,810,18))
    for x in(120,680): b+=f'<circle cx="{x}" cy="70" r="110" fill="#cfe2ff" opacity=".5" filter="url(#b)"/><path d="M{x-5} 100h10v90h-10z" fill="#0a1038"/><path d="M{x-66} 34h132v70H{x-66}z" fill="#0a1038"/>'+''.join(f'<circle cx="{x-45+i*30}" cy="{53+j*32}" r="11" fill="#fffbe0"/>' for i in range(4) for j in range(2))
    b+='<path d="M0 325h800v20H0z" fill="#123a7a"/><path d="M0 345h800v455H0z" fill="url(#ct)"/><g fill="#fff"><path d="M150 372h500v7H150zM150 372h12L-50 600h-24zM638 372h12l224 228h-24zM394 372h12v90h-12z"/><path d="M52 462h696v9H52z"/></g>'
    b+='<!--fg-->'
    # racket
    b+='<g transform="rotate(-24 260 300)"><path d="M236 460h48l-6 190h-36z" fill="#2a1a3a" stroke="#150a26" stroke-width="10"/><path d="M190 372l46 92h48l46-92z" fill="none" stroke="#150a26" stroke-width="34" stroke-linejoin="round"/><path d="M190 372l46 92h48l46-92z" fill="none" stroke="url(#fr)" stroke-width="16" stroke-linejoin="round"/><ellipse cx="260" cy="230" rx="136" ry="170" fill="#fff" opacity=".12"/><g stroke="#fff" stroke-width="4" opacity=".9">'
    for i in range(-5,6):
        x=i*23;h=158*math.sqrt(max(0,1-(x/126)**2));b+=f'<path d="M{260+x} {230-h:.0f}V{230+h:.0f}"/>'
    for i in range(-6,7):
        y=i*24;w=126*math.sqrt(max(0,1-(y/160)**2));b+=f'<path d="M{260-w:.0f} {230+y}H{260+w:.0f}"/>'
    b+='</g><ellipse cx="260" cy="230" rx="136" ry="170" fill="none" stroke="#150a26" stroke-width="42"/><ellipse cx="260" cy="230" rx="136" ry="170" fill="none" stroke="url(#fr)" stroke-width="24"/><path d="M150 170c14-50 44-84 84-98" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".8"/></g>'
    # ball + trail
    b+='<path d="M560 160 830 40v130L600 330z" fill="#e9ff6a" opacity=".45" filter="url(#b2)"/><g stroke="#f4ffb0" stroke-width="9" stroke-linecap="round" opacity=".9"><path d="M650 170 780 112"/><path d="M670 230 790 180"/><path d="M620 120 720 74"/></g>'
    b+=burst(548,246,196,.64,11,'#ffd24a')+burst(548,246,156,.68,11,'#fff6c0',0)
    b+='<circle cx="548" cy="246" r="98" fill="url(#bl)" stroke="#150a26" stroke-width="12"/><path d="M480 180c50 30 60 96 24 148M632 196c-40 10-66 60-40 132" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M510 184a78 78 0 0 1 44-18" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".9"/>'
    return svg(d,b)
def micro():
    d=lg('bg',0,0,800,600,(0,'#e79a4d'),(1,'#a84a2c'))+lg('car',0,-70,0,70,(0,'#ff5a63'),(1,'#c4142f'))+blur('b',10)+rg('sun',120,40,520,(0,'#fff0b8',.45),(1,'#fff0b8',0))
    random.seed(3);b='<rect width="800" height="600" fill="url(#bg)"/>'
    b+='<g fill="#8f3c24" opacity=".35">'+''.join(f'<ellipse cx="{random.randint(0,800)}" cy="{random.randint(0,600)}" rx="{random.randint(8,30)}" ry="{random.randint(4,10)}"/>' for _ in range(40))+'</g>'
    # track: big curve (circle centred bottom right)
    cx,cy=760,720
    b+=f'<circle cx="{cx}" cy="{cy}" r="480" fill="none" stroke="#5e2a1c" stroke-width="272"/><circle cx="{cx}" cy="{cy}" r="480" fill="none" stroke="#3b3350" stroke-width="236"/>'
    for r in(362,598):
        n=int(2*math.pi*r/44);n+=n%2;L=2*math.pi*r/n
        b+=f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#fff" stroke-width="22"/><circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#e8313f" stroke-width="22" stroke-dasharray="{L:.2f} {L:.2f}"/>'
    b+=f'<circle cx="{cx}" cy="{cy}" r="480" fill="none" stroke="#ffd76b" stroke-width="7" stroke-dasharray="46 40"/>'
    # skid marks
    b+=f'<g fill="none" stroke="#17122a" stroke-width="20" opacity=".75" stroke-linecap="round"><path d="M272 640C270 520 290 440 380 330"/><path d="M330 640C330 540 350 470 430 380"/></g>'
    b+='<g fill="#fff" opacity=".5" filter="url(#b)"><circle cx="300" cy="500" r="60"/><circle cx="260" cy="580" r="70"/></g><g fill="#fff4e6">'+''.join(f'<circle cx="{x}" cy="{y}" r="{r}" opacity="{o}"/>' for x,y,r,o in[(330,440,30,.9),(290,480,40,.8),(340,500,34,.7),(262,540,46,.6),(320,570,44,.45),(230,600,40,.4)])+'</g>'
    # car top-down, nose to upper right
    b+='<g transform="translate(446 258) rotate(-62)"><ellipse cx="-14" cy="22" rx="168" ry="86" fill="#120c20" opacity=".5" filter="url(#b)"/><g fill="#17121f" stroke="#17121f" stroke-width="4"><path d="M-110-98h56v36h-56zM-110 62h56v36h-56z"/><path d="M62-100h52v36H62zM62 64h52v36H62z" transform="rotate(8 88 0)"/></g><path d="M-160-60c-4-14 6-22 22-22h230c40 0 66 30 66 82s-26 82-66 82h-230c-16 0-26-8-22-22z" fill="url(#car)" stroke="#2a0d1c" stroke-width="11"/><path d="M-150-16h300v32h-300z" fill="#fff"/><path d="M-60-60H34c12 16 16 100 0 120h-94c-10-20-10-100 0-120z" fill="#2a2145" stroke="#2a0d1c" stroke-width="9"/><path d="M-36-48h52c6 14 8 82 0 96h-52c-6-14-6-82 0-96z" fill="#ff5a63" stroke="#2a0d1c" stroke-width="7"/><path d="M-36-14h54v28h-54z" fill="#fff"/><path d="M42-52c8 30 8 74 0 104" stroke="#9fc4ff" stroke-width="9" fill="none"/><path d="M-176-70h26v140h-26z" fill="#2a2145" stroke="#2a0d1c" stroke-width="9"/><g fill="#fff6b0" stroke="#2a0d1c" stroke-width="7"><path d="M118-66h26v26h-26zM118 40h26v26h-26z"/></g></g>'
    # cactus + rocks + tires
    def cactus(x,y,s):return f'<g transform="translate({x} {y}) scale({s})"><ellipse cx="14" cy="8" rx="60" ry="12" fill="#5e2a1c" opacity=".5"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0V-130M0-50h-46v-40M0-70h44v-44" stroke="#1d3a2a" stroke-width="46"/><path d="M0 0V-130M0-50h-46v-40M0-70h44v-44" stroke="#4fae5e" stroke-width="28"/><path d="M-6-4V-126" stroke="#9be08a" stroke-width="6"/></g><circle cx="0" cy="-150" r="11" fill="#ff7aa8"/></g>'
    b+=cactus(96,230,1.0)+cactus(210,96,.62)+cactus(700,560,.9)
    b+='<rect width="800" height="600" fill="url(#sun)"/>'
    return svg(d,b)

def pinball():
    d=lg('bg',0,0,0,600,(0,'#0d1a5c'),(1,'#1b0b3f'))+rg('gl',400,210,340,(0,'#4d7bff',.8),(1,'#4d7bff',0))+rg('bs',400,372,84,(0,'#ffffff'),(.35,'#d3dcec'),(.75,'#7885a5'),(1,'#36405e'))+lg('fl',0,0,0,70,(0,'#ff7a6b'),(1,'#c01530'))+blur('b',14)+lg('gd',0,0,0,600,(0,'#ffe7a0'),(1,'#b8741c'))
    b='<rect width="800" height="600" fill="url(#bg)"/><g fill="#fff" opacity=".07">'+''.join(f'<path d="M400 330L{400+900*math.cos(a):.0f} {330+900*math.sin(a):.0f}L{400+900*math.cos(a+.16):.0f} {330+900*math.sin(a+.16):.0f}z"/>' for a in[i*math.pi/10 for i in range(20)])+'</g><rect width="800" height="600" fill="url(#gl)"/>'
    b+='<path d="M0 0h70v600H0zM730 0h70v600h-70z" fill="#7a3417"/><path d="M58 0h16v600H58zM726 0h16v600h-16z" fill="url(#gd)" stroke="#12082a" stroke-width="5"/>'
    def bump(x,y,r,c,dk,hit=0):
        o=f'<circle cx="{x}" cy="{y}" r="{r*1.5}" fill="{c}" opacity="{.8 if hit else .35}" filter="url(#b)"/>'
        if hit:o+=burst(x,y,r*1.75,.72,12,'#fff3a8',0)
        return o+f'<circle cx="{x}" cy="{y+8}" r="{r+12}" fill="#12082a"/><circle cx="{x}" cy="{y}" r="{r+10}" fill="#f4f6ff" stroke="#12082a" stroke-width="8"/><circle cx="{x}" cy="{y}" r="{r-6}" fill="{c}" stroke="{dk}" stroke-width="7"/><path d="{star(x,y+2,r*.52)}" fill="#fff"/><path d="M{x-r*.62:.0f} {y-r*.3:.0f}a{r*.7:.0f} {r*.7:.0f} 0 0 1 {r*.5:.0f}-{r*.42:.0f}" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".8"/>'
    b+=bump(230,150,62,'#ff4d5e','#a81226')+bump(570,150,62,'#3f8dff','#1440a8')+bump(400,86,56,'#ffc629','#b36b00')
    b+=''.join(f'<circle cx="{x}" cy="{y}" r="11" fill="#ffe98a" stroke="#12082a" stroke-width="5"/>' for x,y in[(112,250),(100,300),(100,350),(688,250),(700,300),(700,350)])
    # slings
    for s in(1,-1):
        t='' if s==1 else 'translate(800 0) scale(-1 1)'
        b+=f'<g transform="{t}"><path d="M130 330v120l110 60z" fill="#e2364c" stroke="#12082a" stroke-width="12" stroke-linejoin="round"/><path d="M130 330l110 180" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="{star(164,434,18)}" fill="#ffd76b"/></g>'
    # flippers: left up, right down
    b+='<g stroke="#12082a" stroke-width="12" stroke-linejoin="round"><path d="M214 500a36 36 0 0 0 26 62l140-88a17 17 0 0 0-14-30z" fill="#ff5a63" transform="translate(0 20)"/><path d="M586 520a36 36 0 0 1-20 66l-134 16a17 17 0 0 1-4-34z" fill="#ff5a63"/></g><circle cx="238" cy="548" r="17" fill="#fff" stroke="#12082a" stroke-width="7"/><circle cx="570" cy="552" r="17" fill="#fff" stroke="#12082a" stroke-width="7"/>'
    # ball
    b+='<g stroke="#bcd4ff" stroke-linecap="round" opacity=".65"><path d="M392 520V430" stroke-width="54" opacity=".35"/><path d="M372 510v-60M414 530v-70" stroke-width="8"/></g><circle cx="400" cy="356" r="72" fill="url(#bs)" stroke="#12082a" stroke-width="12"/><path d="M350 334a56 56 0 0 1 44-34" stroke="#fff" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M344 372c30 20 80 20 112 0" stroke="#3b4668" stroke-width="7" fill="none" opacity=".7"/>'
    b+=''.join(f'<path d="{star(x,y,r,.3)}" fill="#fff" opacity=".9"/>' for x,y,r in[(310,250,18),(486,268,22),(480,440,14),(320,430,14)])
    return svg(d,b)
def rope():
    d=lg('bg',0,0,0,600,(0,'#4a1a63'),(.45,'#d2456b'),(.8,'#ff9a5a'),(1,'#ffd58a'))+rg('sun',560,330,150,(0,'#fff6cf'),(.7,'#ffdb7a'),(1,'#ffb45e'))+blur('b',20)+lg('cl',0,200,0,600,(0,'#7a2450'),(1,'#35103a'))+lg('hood',0,0,0,120,(0,'#3fc6ff'),(1,'#1467c9'))
    b='<rect width="800" height="600" fill="url(#bg)"/><circle cx="560" cy="330" r="190" fill="#ffd58a" opacity=".55" filter="url(#b)"/><circle cx="560" cy="330" r="128" fill="url(#sun)"/>'
    b+='<g fill="#b8395f" opacity=".7"><path d="M0 330h90l20 60h80l16 80h120v130H0zM800 350h-70l-16 50h-90l-20 80H500v120h300z"/></g>'
    b+='<g fill="#ffe6c4" opacity=".6"><path d="M80 120h130a16 16 0 0 0 0-32h-18a34 34 0 0 0-66-6 26 26 0 0 0-46 16 12 12 0 0 0 0 22zM610 100h120a14 14 0 0 0 0-28h-16a30 30 0 0 0-58-6 24 24 0 0 0-46 34z"/></g>'
    b+='<path d="M0 420h150l24 40h50l20 140H0zM800 440H680l-20 46h-60l-20 114h220z" fill="url(#cl)"/><path d="M0 420h150l10 16H0zM800 440H680l-8 16h128z" fill="#ff9a5a"/>'
    # ring anchor + wire
    b+='<g transform="translate(560 78)"><circle r="78" fill="#ffd24a" opacity=".5" filter="url(#b)"/><circle r="46" fill="none" stroke="#2a0d2e" stroke-width="38"/><circle r="46" fill="none" stroke="#ffc629" stroke-width="20"/><path d="M-40-22a46 46 0 0 1 30-24" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/></g>'
    b+='<path d="M532 118 372 268" stroke="#2a0d2e" stroke-width="16"/><path d="M532 118 372 268" stroke="#fff" stroke-width="7"/><path d="M520 108l22 6-4 24-22-4z" fill="#dfe7f6" stroke="#2a0d2e" stroke-width="6"/>'
    # swing trail
    b+='<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".75"><path d="M60 190C80 300 130 380 220 430" stroke-width="9"/><path d="M30 260c20 80 60 140 120 184" stroke-width="7"/><path d="M110 170c14 70 40 120 90 164" stroke-width="7"/></g>'
    # hero: chunky stickman with scarf
    def limb(p,w=34): return f'<path d="{p}" stroke="#1c0b26" stroke-width="{w+16}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    def limb2(p,c,w=34): return f'<path d="{p}" stroke="{c}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    arms="M300 372 372 272";arm2="M296 384 226 400 176 352";body="M304 366 250 464";l1="M250 464 330 500 392 474";l2="M250 464 214 540 128 552"
    b+='<path d="M286 344c-60-20-110-10-160 30 40-2 60 6 72 20-34 6-54 20-64 44 60-16 110-34 160-60z" fill="#e8313f" stroke="#1c0b26" stroke-width="10" stroke-linejoin="round"/>'
    b+=limb(l2)+limb(l1)+limb(arm2,28)+limb(body,54)+limb2(l2,'#20304f')+limb2(l1,'#2c406a')+limb2(arm2,'#2f9ff0',28)+limb2(body,'#1f7fdc',54)
    b+='<path d="M98 540h44v30H92zM376 450l44-2 6 40-40 8z" fill="#ffd24a" stroke="#1c0b26" stroke-width="9" stroke-linejoin="round"/>'
    b+='<circle cx="340" cy="300" r="0"/>'+limb(arms,30)+limb2(arms,'#3fc6ff',30)+'<circle cx="374" cy="268" r="25" fill="#ffcf9f" stroke="#1c0b26" stroke-width="9"/><circle cx="172" cy="346" r="22" fill="#ffcf9f" stroke="#1c0b26" stroke-width="9"/>'
    b+='<g transform="translate(276 286) rotate(8)"><circle r="68" fill="#ffcf9f" stroke="#1c0b26" stroke-width="11"/><path d="M-68-4C-68-50-36-74 2-74s68 26 68 66c-30-14-60-16-86-12-20 2-36 8-52 16z" fill="#2a1a3a" stroke="#1c0b26" stroke-width="10" stroke-linejoin="round"/><path d="M-66-18c40-16 90-16 132 0v18c-40-14-90-14-132 0z" fill="#e8313f" stroke="#1c0b26" stroke-width="7"/><ellipse cx="14" cy="12" rx="9" ry="13" fill="#1c0b26"/><ellipse cx="46" cy="12" rx="8" ry="13" fill="#1c0b26"/><path d="M8 38c14 14 34 12 42-4z" fill="#fff" stroke="#1c0b26" stroke-width="6" stroke-linejoin="round"/></g>'
    return svg(d,b)
def fluid():
    d=lg('bg',0,0,0,600,(0,'#fff3da'),(1,'#f0c48c'))+lg('w',0,520,0,600,(0,'#b0703c'),(1,'#7a451f'))+blur('b',12)+lg('hl',0,0,60,0,(0,'#fff',.85),(1,'#fff',0))
    b='<rect width="800" height="600" fill="url(#bg)"/><g fill="#fff" opacity=".45"><path d="M-40 600 220 0h110L70 600zM380 600 640 0h60L440 600z"/></g>'
    b+='<path d="M0 520h800v80H0z" fill="url(#w)"/><path d="M0 520h800v12H0z" fill="#d99a5c"/>'
    K='#3a2418'
    P={'r':('#ff4d5e','#c4172e'),'b':('#3f8dff','#1a52c4'),'g':('#25c98a','#0c8055'),'y':('#ffc629','#d18a00'),'v':('#a95cff','#6a22c4')}
    def tube(x,top,layers,h=400,w=124,open_=0):
        r=w/2;bot=top+h;o='';lh=78
        o+=f'<g><path d="M{x} {top}v{h-r}a{r} {r} 0 0 0 {w} 0v-{h-r}z" fill="#fff" opacity=".55"/><clipPath id="c{x}"><path d="M{x+9} {top}v{h-r}a{r-9} {r-9} 0 0 0 {w-18} 0v-{h-r}z"/></clipPath><g clip-path="url(#c{x})">'
        y=bot
        for i,k in enumerate(layers):
            y-=lh+(22 if i==0 else 0);hh=lh+(22 if i==0 else 0)
            o+=f'<path d="M{x} {y}h{w}v{hh+2}H{x}z" fill="{P[k][0]}"/><path d="M{x+w*.72:.0f} {y}h{w*.3:.0f}v{hh+2}h-{w*.3:.0f}z" fill="{P[k][1]}" opacity=".6"/>'
        if layers:o+=f'<ellipse cx="{x+r}" cy="{y}" rx="{r}" ry="11" fill="#fff" opacity=".45"/>'
        o+='</g>'+f'<path d="M{x+24} {top+34}v{h-120}" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".75"/><path d="M{x} {top}v{h-r}a{r} {r} 0 0 0 {w} 0v-{h-r}" fill="none" stroke="{K}" stroke-width="11"/><path d="M{x-14} {top-16}h{w+28}v26h-{w+28}z" fill="#e6f4ff" stroke="{K}" stroke-width="10" stroke-linejoin="round"/></g>'
        return o
    b+='<g fill="#5a2f14" opacity=".4" filter="url(#b)"><ellipse cx="130" cy="545" rx="90" ry="14"/><ellipse cx="400" cy="545" rx="90" ry="14"/><ellipse cx="670" cy="545" rx="90" ry="14"/></g>'
    b+=tube(66,150,['b','y','b','r'])+tube(338,150,['r','r'])+tube(610,150,['g','v','g','y'])
    # pouring tube
    b+='<path d="M404 130c-6 60-4 120-4 210" stroke="#c4172e" stroke-width="40" stroke-linecap="round"/><path d="M400 126c-6 60-4 120-4 214" stroke="#ff4d5e" stroke-width="28" stroke-linecap="round" fill="none"/><path d="M392 150c-2 60-2 110-2 170" stroke="#ffb3ba" stroke-width="7" stroke-linecap="round" fill="none"/>'
    b+='<g transform="translate(408 118) rotate(63)"><path d="M-112 0v-250a56 56 0 0 1 112 0V0z" transform="scale(1 1)" fill="#fff" opacity=".6"/><clipPath id="cp"><path d="M-104 0v-250a48 48 0 0 1 96 0V0z"/></clipPath><g clip-path="url(#cp)"><path d="M-112-310H0v70l-112 58z" fill="#25c98a"/><path d="M-112-182 0-240v120l-112 58z" fill="#3f8dff"/><path d="M-112-62 0-120V0h-14z" fill="#ff4d5e"/><path d="M-32-310H0V0h-14z" fill="#000" opacity=".14"/></g><path d="M-88-40v-190" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".75"/><path d="M-112 0v-250a56 56 0 0 1 112 0V0" fill="none" stroke="#3a2418" stroke-width="11"/><path d="M-126-10H14v24h-140z" fill="#e6f4ff" stroke="#3a2418" stroke-width="10" stroke-linejoin="round"/></g>'
    b+=''.join(f'<path d="{star(x,y,r,.3)}" fill="#ff9a2a"/>' for x,y,r in[(270,300,16),(540,280,20),(560,90,14),(40,90,16)])
    b+='<g fill="#ff4d5e" stroke="#3a2418" stroke-width="6"><circle cx="352" cy="110" r="0"/></g>'
    return svg(d,b)
def cipher():
    d=lg('bg',0,0,0,600,(0,'#c4502c'),(1,'#5a1a12'))+rg('gl',400,260,420,(0,'#ffcf7a',.8),(1,'#ffcf7a',0))+lg('t',0,-90,0,90,(0,'#fffaf0'),(1,'#f0cf98'))+lg('tg',0,-90,0,90,(0,'#fff3a8'),(1,'#ffb81f'))+blur('b',12)+blur('b2',7)
    b='<rect width="800" height="600" fill="url(#bg)"/><g fill="#fff" opacity=".08">'+''.join(f'<path d="M400 300L{400+900*math.cos(a):.0f} {300+900*math.sin(a):.0f}L{400+900*math.cos(a+.18):.0f} {300+900*math.sin(a+.18):.0f}z"/>' for a in[i*math.pi/9 for i in range(18)])+'</g><rect width="800" height="600" fill="url(#gl)"/>'
    G={ # 5x7 block strokes drawn as paths, centred on 0,0
     'W':'M-46-44l20 88 26-64 26 64 20-88','O':'M0-46a44 46 0 1 0 .1 0z','R':'M-32 46v-92h34a27 27 0 0 1 0 54h-34M4 8l34 38','D':'M-34-46v92h26a46 46 0 0 0 0-92z','A':'M-42 46 0-46l42 92M-26 14h52','S':'M32-32c-12-18-62-18-62 8 0 30 66 14 66 46 0 28-54 30-70 6','E':'M34-46h-64v92h64M-30 0h52','T':'M-42-46h84M0-46v92','N':'M-36 46v-92l72 92v-92','P':'M-30 46v-92h32a28 28 0 0 1 0 56h-32'}
    def tile(x,y,k,rot=0,s=1,gold=0,pt=None):
        e='#b3741a' if gold else '#b98a4c'
        return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><path d="M-80-72a16 16 0 0 1 16-16H64a16 16 0 0 1 16 16V92a16 16 0 0 1-16 16H-64a16 16 0 0 1-16-16z" fill="{e}" stroke="#3a140c" stroke-width="11"/><path d="M-80-72a16 16 0 0 1 16-16H64a16 16 0 0 1 16 16V68a16 16 0 0 1-16 16H-64a16 16 0 0 1-16-16z" fill="url(#{"tg" if gold else "t"})" stroke="#3a140c" stroke-width="7"/><path d="{G[k]}" transform="translate(0 -4) scale(.98)" fill="none" stroke="#4a1a10" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/><path d="M-62-70h90" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/></g>'
    for x,y,k,r in[(70,90,'E',-14),(260,60,'T',9),(560,56,'N',-8),(742,120,'A',14),(60,520,'S',12),(250,560,'P',-9),(540,560,'E',10),(740,500,'T',-13)]:
        b+=tile(x,y,k,r,.78)
    b+='<g opacity=".55" filter="url(#b)"><path d="M70 220h660v200H70z" fill="#ffe08a"/></g><g fill="#2a0d08" opacity=".5" filter="url(#b)"><ellipse cx="400" cy="420" rx="330" ry="26"/></g>'
    b+=tile(142,316,'W',-7,1.02,1)+tile(314,286,'O',4,1.02,1)+tile(486,314,'R',-4,1.02,1)+tile(658,284,'D',7,1.02,1)
    b+='<path d="M142 312C220 286 270 280 314 284S430 316 486 312 610 280 658 282" fill="none" stroke="#ff4d3d" stroke-width="15" stroke-linecap="round" opacity=".0"/>'
    b+=''.join(f'<path d="{star(x,y,r,.3)}" fill="#fff"/>' for x,y,r in[(230,190,18),(570,190,22),(400,440,18),(752,390,14),(40,400,14)])
    return svg(d,b)

# The big picture on the home page is the same drawing on a wide sheet: the game's name sits on the
# left, so the scenery carries on that way (as its own mirror image) and the subject keeps to the right.
HERO_W, HERO_H = 1600, 900
HERO_VIEW = (-560, -92, 1360, 765)


def hero_svg(art):
    text = art()
    head, body = text.split('</defs>', 1)
    body = body.rsplit('</svg>', 1)[0]
    back, front = body.split('<!--fg-->', 1)
    back = back.replace('<rect width="800" height="600"', '<rect x="-1" y="-300" width="802" height="1200"')
    mirrored = re.sub(r'<!--solo-->.*?<!--/solo-->', '', back, flags=re.S)
    x, y, w, h = HERO_VIEW
    defs = head.split('<defs>', 1)[1]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}" width="{w}" height="{h}"><defs>{defs}'
            f'<clipPath id="half"><path d="M0-400h900v1400H0z"/></clipPath></defs>'
            f'<g transform="translate(1.5 0) scale(-1 1)"><g clip-path="url(#half)">{mirrored}</g></g><g clip-path="url(#half)">{back}</g>{front}</svg>')


HEROES = {'neon-drift-3d': touge, 'neon-knight': knight, 'synthwave-tennis': tennis, 'grid-overload': swarm, 'glitch-dungeon': dungeon}

COVERS = {
    'neon-drift-3d': touge, 'neon-knight': knight, 'draw-to-smash': draw, 'pixel-gridiron': grid,
    'neon-chess': chess, 'retro-blocks': blocks, 'laser-path': prism, 'cyber-rogue': hexp,
    'glitch-dungeon': dungeon, 'grid-overload': swarm, 'synthwave-tennis': tennis, 'cyber-drifter-2099': micro,
    'quantum-pinball': pinball, 'stickman-rope': rope, 'water-sort': fluid, 'word-block': cipher,
}


def main():
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'thumbs')
    for game in sys.argv[1:] or COVERS:
        big = render(COVERS[game](), 1600, 1200)
        for size, name, quality in (((800, 600), f'{game}-lg.webp', 84), ((400, 300), f'{game}.webp', 84)):
            path = os.path.join(out, name)
            big.resize(size, Image.LANCZOS).save(path, 'WEBP', quality=quality, method=6)
        if game in HEROES:
            wide = render(hero_svg(HEROES[game]), HERO_W * 2, HERO_H * 2).resize((HERO_W, HERO_H), Image.LANCZOS)
            wide.save(os.path.join(os.path.dirname(out), 'hero', f'{game}.webp'), 'WEBP', quality=82, method=6)
            sharp = render(hero_svg(HEROES[game]), 2880, 1620)
            sharp.save(os.path.join(os.path.dirname(out), 'hero', f'{game}-xl.webp'), 'WEBP', quality=72, method=6)
        print(game, os.path.getsize(os.path.join(out, f'{game}.webp')), os.path.getsize(os.path.join(out, f'{game}-lg.webp')))


if __name__ == '__main__':
    main()
