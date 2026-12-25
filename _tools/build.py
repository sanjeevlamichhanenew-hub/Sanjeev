#!/usr/bin/env python3
"""Static site generator for sanjeevlamichhane.com.np (outputs plain HTML into the repo)."""
import json, math, os, html, datetime

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://sanjeevlamichhane.com.np'
M = json.load(open(os.path.join(R, '_tools', 'image-manifest.json')))
VERSION = '20261225a'
EMAIL = 'sanjeevlamichhanenew@gmail.com'
LINKEDIN = 'https://www.linkedin.com/in/sanjeev-lamichhane-658a1b275'
UPDATED = 'December 2026'
e = html.escape

# ---------------------------------------------------------------- icons
P = {
 'arrow': '<path d="M5 12h14M13 5l7 7-7 7"/>',
 'arrow-left': '<path d="M19 12H5M11 19l-7-7 7-7"/>',
 'arrow-up': '<path d="M12 19V5M5 12l7-7 7 7"/>',
 'chev': '<path d="M9 6l6 6-6 6"/>',
 'chev-left': '<path d="M15 6l-6 6 6 6"/>',
 'x': '<path d="M18 6L6 18M6 6l12 12"/>',
 'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
 'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 'moon': '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
 'file': '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
 'download': '<path d="M12 3v12M6 11l6 6 6-6M4 21h16"/>',
 'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
 'linkedin': '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
 'pin': '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 'copy': '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
 'send': '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
 'sound': '<path d="M11 5L6 9H2v6h4l5 4z"/><path class="snd-on" d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/><path class="snd-off" d="M16 9l6 6M22 9l-6 6"/>',
 'chat': '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
 'cog': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 'leaf': '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6"/>',
 'battery': '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M7 10l-2 2h4l-2 2"/>',
 'bolt': '<path d="M13 2L3 14h9l-1 8 10-12h-9z"/>',
 'layers': '<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
 'cube': '<path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
 'chart': '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
 'tool': '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.8 3.8z"/>',
 'flask': '<path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6A2 2 0 0 0 20 19l-6-10V3"/><path d="M7 15h10"/>',
 'users': '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
 'trophy': '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
 'cap': '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
 'brief': '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',
 'target': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 'play': '<path d="M6 4l14 8-14 8z"/>',
 'check': '<path d="M20 6L9 17l-5-5"/>',
 'user': '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 'printer': '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
 'zoom': '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
 'ruler': '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
 'gamepad': '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="18" cy="14" r=".9"/>',
 'route': '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5"/>',
 'hex': '<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/><circle cx="12" cy="12" r="3.6"/>',
 'puzzle': '<path d="M9 3h4v2.5a1.5 1.5 0 0 0 3 0V3h4v6h-2.5a1.5 1.5 0 0 0 0 3H20v8h-6v-2.5a1.5 1.5 0 0 0-3 0V20H4v-7h2.5a1.5 1.5 0 0 0 0-3H4V3z"/>',
 'flag': '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 'timer': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
 'star': '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 'pause': '<path d="M8 5v14M16 5v14"/>',
 'refresh': '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
 'grid': '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
}
def ic(name, cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<svg{c} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{P[name]}</svg>'

BOLT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="bh" d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><circle class="bc" cx="12" cy="12" r="3.6"/><path class="bs" d="M9.6 12h4.8"/></svg>'

def bolt(bid, cls=''):
    c = f' {cls}' if cls else ''
    return f'<button class="bolt{c}" type="button" data-bolt="{bid}" aria-label="Hidden bolt, collect it">{BOLT_SVG}</button>'

# ---------------------------------------------------------------- images
def srcset(name, pre):
    sz = sorted(set(M[name]['sizes']))
    return ', '.join(f'{pre}assets/img/{name}-{w}.webp {w}w' for w in sz), sz

def img(name, alt, pre='', sizes='100vw', eager=False, cls=''):
    ss, sz = srcset(name, pre)
    w = sz[-1]; h = round(w * M[name]['ratio'])
    load = 'fetchpriority="high" decoding="async"' if eager else 'loading="lazy" decoding="async"'
    c = f' class="{cls}"' if cls else ''
    return (f'<img{c} src="{pre}assets/img/{name}-{sz[0]}.webp" srcset="{ss}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="{e(alt)}" {load}>')

def full(name, pre=''):
    return f'{pre}assets/img/{name}-{max(M[name]["sizes"])}.webp'

def loop_video(name, poster, label, pre='', cls=''):
    # Animated WebP made from the original GIF: always plays, like a GIF.
    c = f' class="{cls}"' if cls else ''
    h = {'injection-loop': 225, 'gate-loop': 261}[name]
    return f'<img{c} src="{pre}assets/img/{name}.webp" alt="{e(label)}" width="400" height="{h}" loading="lazy" decoding="async">'

# ---------------------------------------------------------------- gears (blueprint SVG)
def gear_path(n, r, depth, hub):
    pts = []
    step = 2 * math.pi / n
    ro, ri = r + depth / 2, r - depth / 2
    for k in range(n):
        a = k * step
        for frac, rad in ((-0.25, ri), (-0.15, ro), (0.15, ro), (0.25, ri)):
            ang = a + frac * step
            pts.append((rad * math.cos(ang), rad * math.sin(ang)))
    d = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ' Z'
    return d

def gear(cx, cy, n, m, rot0, ratio, cls, spokes=5):
    r = m * n / 2
    d = gear_path(n, r, m * 2.2, 0)
    rim = r - m * 2.6
    sp = ''.join(f'<line x1="0" y1="0" x2="{rim*math.cos(2*math.pi*k/spokes):.1f}" y2="{rim*math.sin(2*math.pi*k/spokes):.1f}"/>' for k in range(spokes))
    return (f'<g transform="translate({cx:.1f},{cy:.1f})"><g class="g {cls}" data-ratio="{ratio:.4f}">'
            f'<g transform="rotate({rot0:.2f})"><path d="{d}"/><circle r="{rim:.1f}"/>{sp}'
            f'<circle r="{m*1.8:.1f}"/><circle r="{m*0.7:.1f}"/></g></g></g>')

# Planetary gearbox around the portrait: the photo sits on the sun gear, four planets orbit it
# inside a fixed ring gear. Tooth counts satisfy Zr = Zs + 2 Zp and (Zs + Zr) / N is whole, so
# every planet meshes with both the sun and the ring. site.js turns the carrier; the same
# formulas place the first frame here so the picture is right before any script runs.
PG_M, PG_ZS, PG_ZP, PG_ZR, PG_N = 7, 44, 8, 60, 4

def ring_path(n, r, depth):
    """Internal gear: teeth point inward. Tooth centres sit at k * 360/n."""
    pts = []
    step = 2 * math.pi / n
    ri, ro = r - depth / 2, r + depth / 2
    for k in range(n):
        a = k * step
        for frac, rad in ((-0.25, ro), (-0.15, ri), (0.15, ri), (0.25, ro)):
            ang = a + frac * step
            pts.append((rad * math.cos(ang), rad * math.sin(ang)))
    return 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ' Z'

def planet_state(c):
    """Carrier angle c (deg) -> sun angle and each planet's (orbit angle, spin angle). Ring fixed."""
    zs, zp, zr, n = PG_ZS, PG_ZP, PG_ZR, PG_N
    ps, pp = 360 / zs, 360 / zp
    sun = c * (1 + zr / zs)
    out = []
    for k in range(n):
        phi = c + k * 360 / n
        out.append((phi, (phi + 180) - pp * (0.5 - (phi - sun) / ps)))
    return sun, out

def gears_svg():
    m, zs, zp, zr = PG_M, PG_ZS, PG_ZP, PG_ZR
    rs, rp, rr = m * zs / 2, m * zp / 2, m * zr / 2
    d = m * 1.9
    sun, planets = planet_state(0)
    # ring phase so planet 0 sits in a ring tooth gap at the start (the others follow from the tooth counts)
    phi0, tp0 = planets[0]
    ring_phase = phi0 - (360 / zr) * ((phi0 - tp0) / (360 / zp) - 0.5)
    out = [f'<circle r="{rr + d / 2 + 7:.1f}" class="pg-rim"/>',
           f'<g transform="rotate({ring_phase:.3f})"><path class="pg-ring" d="{ring_path(zr, rr, d)}"/></g>',
           f'<circle r="{rs + rp:.1f}" class="pg-orbit" stroke-dasharray="2 7"/>',
           f'<g class="pg-sun g-accent" transform="rotate({sun:.3f})"><path d="{gear_path(zs, rs, d, 0)}"/></g>']
    for k, (phi, tp) in enumerate(planets):
        x, y = (rs + rp) * math.cos(math.radians(phi)), (rs + rp) * math.sin(math.radians(phi))
        spokes = ''.join(f'<line x1="0" y1="0" x2="{(rp - m * 1.6) * math.cos(2 * math.pi * q / 3):.1f}" y2="{(rp - m * 1.6) * math.sin(2 * math.pi * q / 3):.1f}"/>' for q in range(3))
        cls = 'pg-planet g-accent pg-lead' if k == 0 else 'pg-planet'
        out.append(f'<g class="{cls}" data-k="{k}" transform="translate({x:.2f},{y:.2f}) rotate({tp:.3f})">'
                   f'<path d="{gear_path(zp, rp, d, 0)}"/><circle r="{rp - m * 1.6:.1f}"/>{spokes}<circle r="{m * 0.7:.1f}"/></g>')
    meta = f'data-zs="{zs}" data-zp="{zp}" data-zr="{zr}" data-n="{PG_N}" data-rc="{rs + rp:.2f}"'
    return ('<svg class="gears" viewBox="0 0 420 420" fill="none" stroke="currentColor" stroke-width="1.2" '
            f'aria-hidden="true" focusable="false" style="overflow:visible" {meta}><g transform="translate(210,210)">' + ''.join(out) + '</g></svg>')

# ---------------------------------------------------------------- page chrome
NAV = [('about', 'About'), ('research', 'Research'), ('projects', 'Projects'), ('experience', 'Experience'), ('skills', 'Skills'), ('contact', 'Contact')]

def head(title, desc, path, pre='', og_image='assets/img/og-card.jpg', extra='', jsonld=None, og_type='website'):
    url = SITE + '/' + path
    ld = ''
    if jsonld:
        ld = '<script type="application/ld+json">' + json.dumps(jsonld, ensure_ascii=False, separators=(',', ':')) + '</script>'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="author" content="Sanjeev Lamichhane">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#f4f2ee" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121417" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Sanjeev Lamichhane">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/{og_image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{SITE}/{og_image}">
<link rel="icon" href="{pre}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{pre}assets/img/apple-touch-icon.png">
<link rel="preload" href="{pre}assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{pre}assets/fonts/space-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{pre}assets/css/site.css?v={VERSION}">
<script>(function(){{try{{var t=localStorage.getItem("theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var d=document.documentElement;d.setAttribute("data-theme",t);if(localStorage.getItem("bp")==="1")d.setAttribute("data-blueprint","");if(localStorage.getItem("gold")==="1")d.setAttribute("data-gold","")}}catch(e){{}}}})();</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-5HFN8SMMJV"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag("js",new Date());gtag("config","G-5HFN8SMMJV");</script>
{ld}{extra}
</head>
'''

def header(pre='', home=False, page=''):
    base = '' if home else f'{pre}index.html'
    cur = ' aria-current="page" class="active"' if page in ('extras', 'playground') else ''
    play = f'<a href="{pre}extras.html"{cur}>{ic("grid")}Extras</a>'
    links = ''.join(f'<li><a href="{base}#{i}">{t}</a></li>' for i, t in NAV) + f'<li class="nav-play">{play}</li>'
    mlinks = ''.join(f'<a href="{base}#{i}">{t}</a>' for i, t in NAV) + play + f'<a href="{pre}cv.html">Résumé / CV</a>'
    return f'''<body>
<a class="skip-link" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"><span></span></div>
<header class="site-header">
  <div class="container nav">
    <a class="brand" href="{pre}index.html" aria-label="Sanjeev Lamichhane, home"><span class="brand-mark">SL</span><span class="brand-name">Sanjeev Lamichhane</span></a>
    <nav aria-label="Primary"><ul class="nav-links">{links}</ul></nav>
    <div class="nav-actions">
      <a class="btn btn-primary btn-sm nav-cv" href="{pre}cv.html">{ic('file')}Résumé</a>
      <button class="icon-btn bp-toggle" type="button" aria-pressed="false" aria-label="Blueprint mode" title="Blueprint mode">{ic('ruler')}</button>
      <button class="icon-btn theme-toggle" type="button" aria-label="Switch theme">{ic('moon','i-moon')}{ic('sun','i-sun')}</button>
      <button class="icon-btn menu-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu">{ic('menu')}</button>
    </div>
  </div>
  <nav class="mobile-menu" id="mobile-menu" aria-label="Mobile">{mlinks}</nav>
</header>
'''

def footer(pre='', sheet='1 OF 1', title='PORTFOLIO'):
    base = f'{pre}index.html'
    proj = ''.join(f'<li><a href="{pre}projects/{p["slug"]}.html">{e(p["short"])}</a></li>' for p in PROJECTS)
    return f'''<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <div>
        <a class="brand" href="{base}"><span class="brand-mark">SL</span><span class="brand-name">Sanjeev Lamichhane</span></a>
        <p class="footer-blurb">Mechanical engineer. M.S. student and Graduate Research Assistant at the University of Dayton, Ohio.</p>
      </div>
      <div><p class="footer-h">Projects</p><ul>{proj}</ul></div>
      <div><p class="footer-h">Connect</p><ul>
        <li><a href="mailto:{EMAIL}">Email</a></li>
        <li><a href="{LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a></li>
        <li><a href="{pre}cv.html">Résumé / CV</a></li>
        <li><a href="{base}#contact">Contact form</a></li>
      </ul></div>
      <div><p class="footer-h">Extras</p><ul>
        <li><a href="{pre}extras.html">All extras</a></li>
        <li><a href="{pre}playground.html">Playground: 11 games</a></li>
        <li><a href="{pre}notes/data-centers.html">Study notes: data centers</a></li>
      </ul></div>
    </div>
    <div class="titleblock" aria-hidden="true">
      <div><small>Title</small>{title}</div>
      <div><small>Drawn by</small>S. Lamichhane</div>
      <div><small>Rev.</small>2026.12</div>
      <div><small>Scale</small>1 : 1</div>
      <div><small>Sheet</small>{sheet}</div>
    </div>
    <p class="muted foot-line">© <span data-year>2026</span> Sanjeev Lamichhane · Last updated {UPDATED}{bolt('b3', 'bolt-inline')}</p>
  </div>
</footer>
<button class="icon-btn to-top" type="button" aria-label="Back to top">{ic('arrow-up')}</button>
<div class="toast" role="status" aria-live="polite"></div>
<script src="{pre}assets/js/site.js?v={VERSION}" defer></script>
</body>
</html>
'''

# ---------------------------------------------------------------- content: projects
PROJECTS = [
 dict(slug='bamboo-panel-machine', short='Bamboo Panel Machine', title='Bamboo Panel Manufacturing Machine',
      cats='design fabrication simulation research', when='2023 – 2024', ctx='B.E. thesis · IOE Pulchowk',
      card_img='bamboo-cad', card_alt='SolidWorks model of the bamboo panel manufacturing machine', feature=True,
      blurb='A prototype machine that glues, forms and hot-presses bamboo strips into structural panels for building use.',
      outcome='Urea-formaldehyde panels reached <b>45.97 MPa</b> peak compressive stress; frame validated in ANSYS.',
      tags=['SolidWorks', 'ANSYS', 'Hot pressing', 'Arduino', 'UTM testing'], pdf='Bamboo.pdf'),
 dict(slug='go-kart', short='FireBall 2.0 Go-Kart', title='FireBall 2.0 Racing Go-Kart',
      cats='design fabrication simulation', when='2023 – 2024', ctx='Mechtrix national Go-Kart race',
      card_img='gokart-cad', card_alt='CAD model of the FireBall 2.0 go-kart chassis', feature=True,
      blurb='Chassis designed, simulated for static and impact loads, and fabricated for a three-day national racing league.',
      outcome='<b>1st place</b> at the Mechtrix 2080 national-level race, top speed <b>85 km/h</b>. My earlier kart won the year before.',
      tags=['SolidWorks', 'ANSYS FEA', 'Chassis design', 'Fabrication'], pdf='Gokart.pdf'),
 dict(slug='injection-molding-machine', short='Injection Molding Machine', title='Injection Molding Machine',
      cats='design fabrication', when='2025', ctx='Fablab Nepal',
      card_video=('injection-loop', 'injection-loop-poster'), card_alt='Animation of the injection molding machine design',
      blurb='A manual plastic injection molding machine based on the open Plasticpreneur design. I modelled, CNC-cut, wired and assembled it.',
      outcome='Built at Fablab Nepal: <b>CNC-routed 18 mm plywood frame</b> with heating and controls wired in.',
      tags=['SolidWorks', 'Vectric Aspire', 'CNC router', 'Electrical integration'], pdf=None),
 dict(slug='lig-supercapacitor', short='LIG Supercapacitors', title='Laser-Induced Graphene Supercapacitors',
      cats='research fabrication', when='2025', ctx='Independent research study',
      card_img='lig-fabricated', card_alt='Fabricated laser-induced graphene supercapacitor electrodes on polyimide tape',
      blurb='Laser-written graphene electrodes on polyimide tape, used to compare six acidic, basic and neutral aqueous electrolytes.',
      outcome='HCl gave the highest areal capacitance (<b>129 µF/cm²</b>); H₂SO₄ the lowest ESR (<b>1.35 Ω</b>).',
      tags=['CO₂ laser', 'Materials', 'Electrochemistry', 'LCR testing'], pdf='Supercapacitor.pdf'),
 dict(slug='fin-gate', short='Automatic Fin Gate', title='Automatic Vertical Fin Gate',
      cats='design', when='2024', ctx='3D Design Hackathon, Mechtrix 2080',
      card_video=('gate-loop', 'gate-loop-poster'), media_cls=' contain', card_alt='Animation of the fin gate opening and closing',
      blurb='A space-saving gate whose interlocking fins fold into the pillars, with a mirrored weight-balance mechanism.',
      outcome='<b>2nd runner-up</b> at the BE-level 3D Design Hackathon; the motor only has to overcome friction.',
      tags=['SolidWorks', 'Mechanisms', 'Linkages', 'Motion study'], pdf='Gate.pdf'),
]
for i, p in enumerate(PROJECTS):
    p['prev'] = PROJECTS[i - 1]; p['next'] = PROJECTS[(i + 1) % len(PROJECTS)]

FILTERS = [('all', 'All'), ('design', 'Machine design'), ('fabrication', 'Fabrication'), ('simulation', 'Simulation (FEA)'), ('research', 'Research')]

def project_card(p):
    pre = ''
    feat = ' feature' if p.get('feature') else ''
    if 'card_video' in p:
        v, poster = p['card_video']
        hid = bolt('b2', 'bolt-card') if p['slug'] == 'fin-gate' else ''
        media = f'<div class="card-media{p.get("media_cls","")}">{loop_video(v, poster, p["card_alt"])}<span class="card-badge">{ic("play")}Animation</span>{hid}</div>'
    else:
        media = f'<div class="card-media">{img(p["card_img"], p["card_alt"], sizes="(min-width:1080px) 540px, (min-width:760px) 50vw, 100vw")}</div>'
    tags = ''.join(f'<span class="tag">{e(t)}</span>' for t in p['tags'])
    pdf = (f'<a class="pdf" href="files/{p["pdf"]}" target="_blank" rel="noopener">{ic("file")}Report (PDF)</a>' if p['pdf'] else '')
    return f'''<article class="card reveal{feat}" data-cats="{p['cats']}">
  {media}
  <div class="card-body">
    <div class="card-meta">{p['when']} · {e(p['ctx'])}</div>
    <h3><a href="projects/{p['slug']}.html">{e(p['title'])}</a></h3>
    <p>{e(p['blurb'])}</p>
    <div class="outcome">{ic('target')}<span>{p['outcome']}</span></div>
    <div class="tags">{tags}</div>
    <div class="card-foot"><span class="more">Read case study {ic('arrow')}</span>{pdf}</div>
  </div>
</article>'''

# ---------------------------------------------------------------- JSON-LD
PERSON = {
  "@type": "Person", "@id": SITE + "/#person", "name": "Sanjeev Lamichhane", "url": SITE + "/",
  "image": SITE + "/assets/img/profile-960.webp", "email": "mailto:" + EMAIL,
  "jobTitle": "Graduate Research Assistant; M.S. student in Mechanical Engineering",
  "description": "Mechanical engineer specialising in machine design, finite element analysis, digital fabrication and materials testing. M.S. Mechanical Engineering student and graduate research assistant at the University of Dayton.",
  "affiliation": {"@type": "CollegeOrUniversity", "name": "University of Dayton", "address": {"@type": "PostalAddress", "addressLocality": "Dayton", "addressRegion": "OH", "addressCountry": "US"}},
  "alumniOf": [{"@type": "CollegeOrUniversity", "name": "Pulchowk Campus, Institute of Engineering, Tribhuvan University"}],
  "address": {"@type": "PostalAddress", "addressLocality": "Dayton", "addressRegion": "OH", "addressCountry": "US"},
  "knowsAbout": ["Mechanical engineering", "Machine design", "Mechanism design", "Finite element analysis", "ANSYS", "SolidWorks",
                 "CNC machining", "Digital fabrication", "3D printing", "Bamboo composite panels", "Laser-induced graphene", "Supercapacitors",
                 "Energy auditing", "Decarbonization"],
  "award": ["1st place, Mechtrix 2080 (2023-24) national-level Go-Kart race (IOE Pulchowk)", "1st place, Mechtrix 2079 (2022-23) national-level Go-Kart race (IOE Pulchowk)",
            "2nd runner-up, BE-level 3D Design Hackathon, Mechtrix 2080"],
  "hasOccupation": {"@type": "Occupation", "name": "Mechanical Engineer"},
  "sameAs": [LINKEDIN],
}

# ---------------------------------------------------------------- HOME
# ---------------------------------------------------------------- playground teaser art + games list
def art(kind):
    """Small animated SVG thumbnails for game cards (CSS/SMIL, no JS)."""
    if kind == 'gears':
        g1 = gear_path(14, 30, 7, 0); g2 = gear_path(9, 19.3, 7, 0)
        return (f'<svg class="art" viewBox="0 0 160 100" aria-hidden="true"><g transform="translate(62,52)"><g class="sp sp-a"><path d="{g1}"/><circle r="8"/></g></g>'
                f'<g transform="translate(113.5,52)"><g class="sp sp-b"><g transform="rotate(20)"><path d="{g2}"/><circle r="5"/></g></g></g>'
                '<path class="ln" d="M8 52H152" stroke-dasharray="6 3 1 3"/></svg>')
    if kind == 'kart':
        trk = 'M30 20H130a30 30 0 0 1 0 60H30a30 30 0 0 1 0-60z'
        return (f'<svg class="art" viewBox="0 0 160 100" aria-hidden="true"><path class="trk" d="{trk}"/>'
                f'<path class="ln" d="{trk}" stroke-dasharray="4 6"/><path class="fin" d="M80 12v16"/>'
                '<g><rect class="kart" x="-7" y="-4.5" width="14" height="9" rx="2.5"/><circle class="hd" cx="1" cy="0" r="2.6"/>'
                f'<animateMotion dur="4.5s" repeatCount="indefinite" rotate="auto" path="{trk}"/></g></svg>')
    if kind == 'press':
        return ('<svg class="art" viewBox="0 0 160 100" aria-hidden="true"><path class="ln" d="M40 12V90M120 12V90M30 90H130"/>'
                '<g class="platen"><rect x="44" y="22" width="72" height="12" rx="2"/><path d="M80 8v14"/></g>'
                '<rect class="panel" x="50" y="70" width="60" height="8" rx="1.5"/><rect x="44" y="78" width="72" height="12" rx="2"/>'
                '<g transform="translate(142,40)"><circle r="12"/><path class="needle" d="M0 0L0 -9"/></g></svg>')
    if kind == 'bridge':
        return ('<svg class="art" viewBox="0 0 160 100" aria-hidden="true"><path class="ln" d="M6 70H40M120 70H154"/>'
                '<path class="beam" d="M40 70L60 50L80 70L100 50L120 70M40 70H120M60 50H100"/><circle cx="40" cy="70" r="3"/><circle cx="120" cy="70" r="3"/>'
                '<g class="truck"><rect x="14" y="59" width="18" height="9" rx="2"/></g></svg>')
    if kind == 'pipes':
        return ('<svg class="art" viewBox="0 0 160 100" aria-hidden="true"><rect class="ln" x="20" y="15" width="120" height="70" rx="4"/>'
                '<path class="pipe" d="M20 50H60V30H100V70H140"/><path class="flow" d="M20 50H60V30H100V70H140"/></svg>')
    if kind == 'balance':
        return ('<svg class="art" viewBox="0 0 160 100" aria-hidden="true"><path class="ln" d="M80 30V90M60 90H100"/>'
                '<g class="rock"><path d="M30 30H130"/><circle cx="80" cy="30" r="4"/><rect x="34" y="34" width="12" height="14" rx="2"/><rect x="112" y="34" width="12" height="14" rx="2"/></g></svg>')
    if kind == 'slide':
        cells = ''.join(f'<rect x="{31+c*34}" y="{8+r*29}" width="30" height="25" rx="3" class="{"tile" if (r, c) != (2, 2) else "gap"}"/>' for r in range(3) for c in range(3))
        return f'<svg class="art" viewBox="0 0 160 100" aria-hidden="true">{cells}</svg>'
    if kind == 'rocket':
        return ('<svg class="art fun" viewBox="0 0 160 100" aria-hidden="true"><rect x="0" y="0" width="160" height="100" fill="#060b1a" stroke="none"/>'
                '<circle cx="80" cy="50" r="7" fill="#ffcc33" stroke="none"/><circle cx="80" cy="50" r="30" fill="none" stroke="rgba(255,255,255,.25)" stroke-dasharray="2 4"/>'
                '<circle cx="80" cy="50" r="44" fill="none" stroke="rgba(124,242,176,.5)" stroke-dasharray="2 4"/>'
                '<path d="M50 50 C 52 14, 116 10, 124 50" fill="none" stroke="#ffb02e" stroke-width="2" stroke-dasharray="3 3"/>'
                '<circle cx="50" cy="50" r="4" fill="#3d9bff" stroke="none"/><circle cx="124" cy="50" r="4" fill="#ff6b4a" stroke="none"/>'
                '<g class="rk-fly"><path d="M0 -4 L9 0 L0 4 L2 0 Z" fill="#fff" stroke="none" transform="translate(84 21) rotate(8)"/></g></svg>')
    if kind == 'rack':
        return ('<svg class="art" viewBox="0 0 160 100" aria-hidden="true"><rect class="ln" x="8" y="10" width="144" height="80" rx="6"/>'
                + ''.join(f'<rect x="{30+i*28}" y="18" width="20" height="64" rx="2"/><path class="ln" d="M{33+i*28} 30h14M{33+i*28} 42h14M{33+i*28} 54h14M{33+i*28} 66h14"/>' for i in range(4))
                + '<path class="pipe" d="M14 86H146"/><path class="flow" d="M14 86H146"/></svg>')
    if kind == 'quiz':
        return ('<svg class="art" viewBox="0 0 160 100" aria-hidden="true"><rect class="ln" x="30" y="16" width="100" height="68" rx="8"/>'
                '<text x="80" y="64" text-anchor="middle" class="q">?</text></svg>')
    if kind == 'crane':
        cols = ['#ff6b4a', '#ffb02e', '#2fb4ff', '#3ccf7a']
        boxes = ''.join(f'<rect x="{62+dx}" y="{69-i*12}" width="36" height="11" rx="1.5" fill="{cols[i]}" stroke="none"/>' for i, dx in enumerate([0, 4, -3, 2]))
        return ('<svg class="art fun" viewBox="0 0 160 100" aria-hidden="true"><rect x="0" y="0" width="160" height="100" fill="url(#skyg)" stroke="none"/>'
                '<defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ec8ff"/><stop offset="1" stop-color="#ffd9b0"/></linearGradient></defs>'
                '<rect x="0" y="91" width="160" height="9" fill="#3a4a5c" stroke="none"/>'
                '<rect x="54" y="80" width="52" height="11" fill="#8b96a3" stroke="none"/>' + boxes +
                '<rect x="0" y="6" width="160" height="6" fill="#f2b705" stroke="none"/>'
                '<g class="cr-hook"><path d="M80 12V24" stroke="#2c3a4a" stroke-width="1.5"/><rect x="62" y="24" width="36" height="11" rx="1.5" fill="#a374ff" stroke="none"/></g></svg>')
    if kind == 'drone':
        return ('<svg class="art fun" viewBox="0 0 160 100" aria-hidden="true"><rect x="0" y="0" width="160" height="100" fill="url(#facg)" stroke="none"/>'
                '<defs><linearGradient id="facg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe7ff"/><stop offset="1" stop-color="#ffe9c7"/></linearGradient></defs>'
                '<rect x="0" y="0" width="160" height="9" fill="#3b4a5e" stroke="none"/><rect x="0" y="90" width="160" height="10" fill="#465566" stroke="none"/>'
                '<g class="dr-pipes"><rect x="96" y="9" width="18" height="28" fill="#ff7a2f" stroke="none"/><rect x="96" y="66" width="18" height="24" fill="#ff7a2f" stroke="none"/>'
                '<rect x="140" y="9" width="18" height="44" fill="#18b6a8" stroke="none"/><rect x="140" y="80" width="18" height="10" fill="#18b6a8" stroke="none"/>'
                '<rect x="101" y="46" width="9" height="8" fill="#e0a45a" stroke="none"/></g>'
                '<g class="dr-fly"><rect x="34" y="47" width="22" height="9" rx="4" fill="#ff5a3c" stroke="none"/><path d="M28 45h34" stroke="#2c3a4a" stroke-width="2"/>'
                '<ellipse cx="29" cy="43" rx="7" ry="1.6" fill="#fff" stroke="none"/><ellipse cx="61" cy="43" rx="7" ry="1.6" fill="#fff" stroke="none"/></g></svg>')
    if kind == 'merge':
        def gear(cx, cy, r, col, n, lab):
            import math
            pts = []
            for i in range(n * 2):
                a = i / (n * 2) * 2 * math.pi
                rr = r if i % 2 == 0 else r * 0.8
                pts.append(f'{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}')
            return (f'<polygon points="{" ".join(pts)}" fill="{col}" stroke="none"/><circle cx="{cx}" cy="{cy}" r="{r*0.45:.1f}" fill="#fff" opacity=".35" stroke="none"/>'
                    f'<text x="{cx}" y="{cy+4}" text-anchor="middle" font-size="11" font-weight="800" fill="#13243a" stroke="none">{lab}</text>')
        return ('<svg class="art fun" viewBox="0 0 160 100" aria-hidden="true"><rect x="0" y="0" width="160" height="100" fill="#1b2a4a" stroke="none"/>'
                + gear(42, 78, 15, '#2fb4ff', 10, 2) + gear(74, 78, 15, '#2fb4ff', 10, 2) + gear(106, 78, 15, '#3ccf7a', 10, 3)
                + gear(74, 48, 15, '#ffb02e', 12, 4)
                + '<g class="gm-drop">' + gear(106, 30, 15, '#3ccf7a', 10, 3) + '</g></svg>')
    return ''

GAMES = [
 dict(id='crane', title='Crane Stack', kind='Quick game', art='crane', time='30 sec', proj=None, fun=True,
      max=9, pitch='Tap to drop the swinging box. Stack it high, keep it straight.'),
 dict(id='drone', title='Drone Dash', kind='Quick game', art='drone', time='30 sec', proj=None, fun=True,
      max=9, pitch='Hold to fly up, let go to drop. Grab parcels, dodge the pipes.'),
 dict(id='gear-merge', title='Gear Merge', kind='Quick game', art='merge', time='2 min', proj=None, fun=True,
      max=9, pitch='Tap to drop a gear. Match two to make a bigger one and set off chains.'),
 dict(id='rocket', title='Rocket to the Planets', kind='Orbital mechanics', art='rocket', time='7 missions', proj=None, note='Real orbital physics',
      max=21, pitch='Drag to aim one engine burn and coast on real gravity to the Moon, Mars, Venus and Saturn. To fall inward, you slow down.'),
 dict(id='bridge', title='Bridge Builder', kind='Structures', art='bridge', time='12 levels', proj=('go-kart', 'Chassis FEA'),
      max=36, pitch='Build a truss and send a truck across. Watch it bend, and see exactly which member fails and why.'),
 dict(id='quiz', title="Engineer's Quiz", kind='Quiz', art='quiz', time='9 sets', proj=None, note='Every answer explained',
      max=27, pitch='Kettles, pharaohs and results that catch out professors. Some answers have a twist, some are exactly what you think. One set has no engineering at all. No maths.'),
 dict(id='gear-train', title='Gear Train', kind='Puzzle', art='gears', time='16 levels', proj=('go-kart', 'FireBall 2.0 drivetrain'),
      max=48, pitch='Link the motor to the output at the right speed. Expert levels have you design compound and planetary gearboxes.'),
 dict(id='balance', title='Fin Gate Balance', kind='Physics', art='balance', time='12 levels', proj=('fin-gate', 'Automatic Fin Gate'),
      max=36, pitch='Balance the fin so the motor only fights friction. Expert levels have you design a spring counterbalance.'),
 dict(id='kart', title='Kart Time Trial', kind='Arcade', art='kart', time='2 min', proj=('go-kart', 'FireBall 2.0 Go-Kart'),
      pitch='Drive the FireBall 2.0 around the track and beat your best lap.'),
 dict(id='hot-press', title='Hot Press', kind='Timing', art='press', time='1 min', proj=('bamboo-panel-machine', 'Bamboo Panel Machine'),
      pitch='Build pressure and heat, then release in the green zone to press a strong panel.'),
 dict(id='pipes', title='Hydraulic Pipes', kind='Puzzle', art='pipes', time='2 min', proj=('bamboo-panel-machine', 'Bottle-jack press'),
      pitch='Rotate pipe sections to route oil from the pump to the press cylinder.'),
]

TOUR = [
 {"sel": ".hero-grid", "t": "Who I am", "d": "Mechanical engineer. M.S. student and Graduate Research Assistant at the University of Dayton, seeking PhD positions and engineering roles."},
 {"sel": ".stats", "t": "Results in numbers", "d": "Two national go-kart wins, an 85 km/h kart, bamboo panels at 45.97 MPa and graphene supercapacitors at 129 µF/cm²."},
 {"sel": ".projects", "t": "Projects", "d": "Five projects, each with the problem, my role, the method and the measured results. Open any card for the full story."},
 {"sel": "#experience .container", "t": "Experience", "d": "Research assistant at Dayton, a year building machines at Fablab Nepal, and energy audits at Multiscope Solution."},
 {"sel": "#skills .skills", "t": "Skills", "d": "SolidWorks and ANSYS for design and analysis, CNC and laser for fabrication, UTM and LCR for testing."},
 {"sel": "#contact .contact-grid", "t": "Get in touch", "d": "Email is the fastest way to reach me. The résumé is one click away, and the Playground is there if you want a break.", "end": True},
]

SHOWCASE = ['Cleopatra lived closer', 'A 100 W computer and a 100 W electric heater', 'When is an electric kettle', 'A heat pump uses 1 kWh',
            'You flick drops of water onto two pans', 'The air stays at +3', 'You are in a small boat on a pond', 'You stir a cup of tea', 'Tyrannosaurus rex lived closer',
            'Two identical cars, one black', 'From the top of a tall tower']

def showcase():
    import re
    src = open(os.path.join(R, 'assets', 'js', 'play', 'quiz.js'), encoding='utf-8').read()
    out = []
    for m in re.finditer(r'q: ("(?:[^"\\]|\\.)*"), a: (\[[^\]]*\]),\s*why: ("(?:[^"\\]|\\.)*")', src):
        q = json.loads(m.group(1))
        if any(q.startswith(k) for k in SHOWCASE):
            out.append({'q': q, 'a': json.loads(m.group(2)), 'why': json.loads(m.group(3))})
    assert len(out) == len(SHOWCASE), (len(out), 'showcase questions not all found')
    return out

def play_teaser():
    picks = [g for g in GAMES if g['id'] in ('rocket', 'bridge', 'kart')]
    cards = ''.join(
        f'<a class="teaser reveal" href="playground.html#{g["id"]}"><span class="teaser-art">{art(g["art"])}</span>'
        f'<span class="teaser-txt"><small>{g["kind"]} · {g["time"]}</small><b>{e(g["title"])}</b><span>{e(g["pitch"])}</span></span>'
        f'<span class="teaser-go">Play {ic("arrow")}</span></a>' for g in picks)
    return (f'''
<!-- ============ PLAYGROUND TEASER ============ -->
<section class="section play-band" id="play" aria-labelledby="play-title">
  <div class="container">
    <div class="section-head reveal"><span class="eyebrow">{ic('gamepad')}Playground</span><h2 id="play-title">Play with the engineering</h2>
      <p>Start with one question from my quiz. Then try eleven small games, three for anyone and eight that run real engineering physics.</p></div>
    <div class="qod reveal" data-qod role="group" aria-labelledby="qod-q">
      <div class="qod-top"><span class="qod-tag">{ic('star')}Quiz question</span><span class="qod-hint">Pick one, then see why</span></div>
      <h3 class="qod-q" id="qod-q">Loading a question…</h3>
      <div class="qod-opts" role="group" aria-labelledby="qod-q"></div>
      <div class="qod-fb" role="status" aria-live="polite"></div>
      <noscript><p><a href="playground.html#quiz">Play the quiz</a></p></noscript>
    </div>
    <script type="application/json" id="qod-data">{json.dumps(showcase(), ensure_ascii=False)}</script>
    <div class="teasers">{cards}</div>
    <a class="btn btn-light reveal" href="playground.html">See all 11 games {ic('arrow')}</a>
  </div>
</section>
''')

def home():
    pre = ''
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "ProfilePage", "@id": SITE + "/#page", "url": SITE + "/", "name": "Sanjeev Lamichhane, Mechanical Engineer",
         "dateModified": "2026-12-20", "mainEntity": {"@id": SITE + "/#person"}},
        PERSON,
        {"@type": "WebSite", "@id": SITE + "/#site", "url": SITE + "/", "name": "Sanjeev Lamichhane", "publisher": {"@id": SITE + "/#person"}},
        {"@type": "ItemList", "name": "Selected projects", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "url": f"{SITE}/projects/{p['slug']}.html", "name": p['title']} for i, p in enumerate(PROJECTS)]}
    ]}
    counts = {k: sum(1 for p in PROJECTS if k == 'all' or k in p['cats'].split()) for k, _ in FILTERS}
    filt = ''.join(f'<button class="filter" type="button" data-filter="{k}" aria-pressed="{"true" if k=="all" else "false"}">{t}<span class="count">{counts[k]}</span></button>' for k, t in FILTERS)
    cards = '\n'.join(project_card(p) for p in PROJECTS)
    out = head('Sanjeev Lamichhane | Mechanical Engineer, Machine Design and FEA',
               'Mechanical engineer and graduate research assistant at the University of Dayton. Machine design, ANSYS, fabrication and energy, with five project case studies.',
               '', pre, jsonld=ld,
               extra=f'<link rel="preload" as="image" href="assets/img/profile-480.webp" imagesrcset="assets/img/profile-480.webp 480w, assets/img/profile-960.webp 960w" imagesizes="(min-width:960px) 300px, 60vw">')
    out += header(pre, home=True)
    out += f'''<main id="main">

<!-- ============ HERO ============ -->
<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="container">
    <div class="hero-grid">
      <div>
        <span class="status-pill"><span class="status-dot" aria-hidden="true"></span>Seeking PhD positions &amp; engineering roles</span>
        <h1 id="hero-title">Sanjeev <span class="name-accent">Lamichhane</span></h1>
        <p class="hero-role">Mechanical Engineer <span>· M.S. student &amp; Graduate Research Assistant, University of Dayton</span></p>
        <p class="lead">I design machines, check them in ANSYS and build them. Past work includes a hot press for bamboo panels, go-karts that won two national races, and graphene supercapacitors made with a CO₂ laser.</p>
        <p class="paths-label">Pick a route</p>
        <div class="paths" role="group" aria-label="Pick a route through the site">
          <a class="path path-cv" href="cv.html">{ic('file')}<span><b>Just the CV</b><small>One page, PDF download</small></span></a>
          <button class="path" type="button" data-tour-start>{ic('route')}<span><b>60-second tour</b><small>The highlights, step by step</small></span></button>
          <a class="path" href="extras.html">{ic('grid')}<span><b>Extras</b><small>Games and study notes</small></span></a>
        </div>
      </div>
      <div class="hero-visual">
        {gears_svg()}
        <span class="gear-hint" aria-hidden="true">{ic('refresh')}Drag the gears</span>
        {bolt('b1', 'bolt-hero')}
        <div class="hero-photo">{img('profile', 'Portrait of Sanjeev Lamichhane', sizes='(min-width:960px) 300px, 60vw', eager=True)}</div>
        <div class="hero-tag t1"><span class="ico">{ic('cap')}</span><span><b>University of Dayton</b><small>M.S. Mechanical Eng. · 2026 –</small></span></div>
        <div class="hero-tag t2"><span class="ico">{ic('trophy')}</span><span><b>2× race winner</b><small>Mechtrix Go-Kart</small></span></div>
      </div>
    </div>
    <div class="stats reveal" role="group" aria-label="Highlights">
      <div class="stat"><div class="stat-num"><span data-count="2">2</span><small>×</small></div><div class="stat-label">1st place, national-level Go-Kart race</div></div>
      <div class="stat"><div class="stat-num"><span data-count="85">85</span><small>km/h</small></div><div class="stat-label">Top speed of the FireBall 2.0 kart</div></div>
      <div class="stat"><div class="stat-num"><span data-count="45.97">45.97</span><small>MPa</small></div><div class="stat-label">Peak compressive stress of pressed bamboo panels</div></div>
      <div class="stat"><div class="stat-num"><span data-count="129">129</span><small>µF/cm²</small></div><div class="stat-label">Best areal capacitance of LIG supercapacitors</div></div>
    </div>
  </div>
</section>

<!-- ============ ABOUT ============ -->
<section class="section section-alt" id="about" aria-labelledby="about-title">
  <div class="container">
    <div class="section-head reveal"><span class="eyebrow">01</span><h2 id="about-title">About</h2></div>
    <div class="about-grid">
      <div class="about-text reveal">
        <p>I am a mechanical engineer. On most of my projects I did the CAD, the finite element analysis, the fabrication and the testing myself. The work covers mechanisms, structural and thermal simulation, CNC and laser fabrication, and materials testing.</p>
        <p>After my B.E. in Mechanical Engineering at <b>Pulchowk Campus (IOE, Tribhuvan University)</b>, I worked on energy audits and municipal energy plans at Multiscope Solution, then spent a year at <b>Fablab Nepal</b> designing and building machines and teaching students and teachers digital fabrication.</p>
        <p>Since August 2026 I’ve been pursuing an <b>M.S. in Mechanical Engineering at the University of Dayton</b>, Ohio, where I also work as a <b>graduate research assistant</b>.</p>
      </div>
      <aside class="facts reveal" aria-label="Quick facts">
        <dl>
          <div class="fact"><dt>Now</dt><dd>M.S. Mechanical Engineering<span>University of Dayton · since Aug 2026</span></dd></div>
          <div class="fact"><dt>Role</dt><dd>Graduate Research Assistant<span>University of Dayton</span></dd></div>
          <div class="fact"><dt>Based in</dt><dd>Dayton, Ohio, USA</dd></div>
          <div class="fact"><dt>Focus</dt><dd>Machine design · FEA · fabrication · materials</dd></div>
          <div class="fact"><dt>Open to</dt><dd>PhD positions, research collaborations, engineering roles &amp; internships</dd></div>
          <div class="fact"><dt>Email</dt><dd><a class="link" href="mailto:{EMAIL}">sanjeevlamichhanenew<wbr>@gmail.com</a></dd></div>
        </dl>
      </aside>
    </div>
  </div>
</section>

<!-- ============ RESEARCH ============ -->
<section class="section" id="research" aria-labelledby="research-title">
  <div class="container">
    <div class="section-head reveal"><span class="eyebrow">02</span><h2 id="research-title">Research interests</h2>
      <p>Each topic links to a project where I have already worked on it.</p></div>
    <div class="interests">
      <article class="interest reveal"><div class="interest-icon">{ic('cog')}</div><h3>Machine design &amp; mechanisms</h3>
        <p>Cam–follower presses, linkages and weight-balanced mechanisms; designing machines that are simple to build locally and reliable to run.</p>
        <div class="evidence"><a href="projects/bamboo-panel-machine.html">Bamboo press</a><a href="projects/fin-gate.html">Fin gate</a><a href="projects/injection-molding-machine.html">Injection molder</a></div></article>
      <article class="interest reveal"><div class="interest-icon">{ic('layers')}</div><h3>Finite element analysis</h3>
        <p>Static, impact and steady-state thermal analysis in ANSYS to size structures and catch failure modes before cutting any metal.</p>
        <div class="evidence"><a href="projects/go-kart.html">Go-kart chassis</a><a href="projects/bamboo-panel-machine.html">Press frame</a></div></article>
      <article class="interest reveal"><div class="interest-icon">{ic('leaf')}</div><h3>Sustainable materials &amp; manufacturing</h3>
        <p>Bamboo composite panels as a low-carbon structural material, adhesive selection and compressive testing, and small-scale plastic processing.</p>
        <div class="evidence"><a href="projects/bamboo-panel-machine.html">Bamboo panels</a><a href="projects/injection-molding-machine.html">Plastic molding</a></div></article>
      <article class="interest reveal"><div class="interest-icon">{ic('battery')}</div><h3>Energy storage &amp; energy systems</h3>
        <p>Laser-induced graphene electrodes for supercapacitors, plus work on energy audits, energy planning and GHG projections.</p>
        <div class="evidence"><a href="projects/lig-supercapacitor.html">LIG supercapacitors</a><a href="#experience">Energy audits</a></div></article>
    </div>
    <div class="research-cta reveal"><p><b>For professors:</b> I am looking for PhD positions in these areas. My CV and project reports are on this site.</p><a class="btn btn-primary btn-sm" href="#contact">Get in touch {ic('arrow')}</a></div>
  </div>
</section>

<!-- ============ PROJECTS ============ -->
<section class="section section-alt" id="projects" aria-labelledby="projects-title">
  <div class="container">
    <div class="section-head reveal"><span class="eyebrow">03</span><h2 id="projects-title">Projects</h2>
      <p>Each page covers the problem, my role, the method and the results.</p></div>
    <div class="filters" role="group" aria-label="Filter projects">{filt}</div>
    <p id="filter-status" class="sr-only" aria-live="polite"></p>
    <div class="projects">
{cards}
    </div>
    <div class="more-work reveal">
      <h3>More work</h3>
      <ul class="mini-list">
        <li class="mini"><span class="when">Internship · Oct – Dec 2023</span><b>Ropeway gondola &amp; chassis modelling</b><span>3D modelling of a ropeway gondola and chassis, and design of the driving mechanism, at Ropeway Nepal.</span></li>
        <li class="mini"><span class="when">Earlier go-karts · 1st &amp; 3rd year</span><b>Pulsar-powered kart (75 km/h), 1st place</b><span>A chassis built around a 180 cc Bajaj Pulsar engine won Mechtrix 2079 (2022–23); my first kart raced at Mechtrix 2076 (2019–20).</span></li>
        <li class="mini"><span class="when">Safety device</span><b>SuffoSafe bathroom smoke evacuation</b><span>An automatic system that detects smoke and vapour build-up and ventilates the room, prompted by a real suffocation incident.</span></li>
        <li class="mini"><span class="when">Personal project</span><b>Chess-playing robot</b><span>A self-initiated project to design and develop a chess-playing robot, worked on independently alongside my Fablab role.</span></li>
      </ul>
    </div>
  </div>
</section>

{play_teaser()}
<!-- ============ EXPERIENCE ============ -->
<section class="section" id="experience" aria-labelledby="exp-title">
  <div class="container">
    <div class="section-head reveal"><span class="eyebrow">04</span><h2 id="exp-title">Experience &amp; education</h2></div>
    <div class="tl-wrap">
      <div class="reveal">
        <h3 class="tl-title">{ic('brief')}Experience</h3>
        <ol class="timeline">
          <li class="tl-item current"><span class="tl-when">Aug 2026 – Present</span><h4>Graduate Research Assistant <span class="now-badge">NOW</span></h4><p class="tl-org">University of Dayton <span>· Dayton, Ohio, USA</span></p>
            <ul><li>Research assistantship alongside M.S. studies in Mechanical Engineering.</li></ul></li>
          <li class="tl-item"><span class="tl-when">Apr 2025 – Apr 2026</span><h4>Technical Assistant, Design &amp; Fabrication</h4><p class="tl-org">Fablab Nepal</p>
            <ul><li>Designed and built machines end-to-end, including a plastic <a href="projects/injection-molding-machine.html">injection molding machine</a>.</li>
                <li>CAD in SolidWorks, Vectric Aspire and CorelDRAW; ran CNC laser, 3-axis CNC router, 3D printers, vinyl cutter and PCB milling.</li>
                <li>Trained teachers and students in 3D printing, laser cutting and basic electronics.</li></ul></li>
          <li class="tl-item"><span class="tl-when">Jun 2024 – Apr 2025</span><h4>Mechanical Engineer, Energy</h4><p class="tl-org">Multiscope Solution Pvt. Ltd. <span>· Nepal government energy projects</span></p>
            <ul><li>Developed Municipal Energy Plans for the shift from traditional fuels to efficient modern energy; energy modelling and GHG projections.</li>
                <li>Performed energy audits and contributed to Nepal’s national Energy Audit Guidelines (2024).</li></ul></li>
          <li class="tl-item"><span class="tl-when">Oct – Dec 2023</span><h4>Design &amp; Modelling Intern</h4><p class="tl-org">Ropeway Nepal</p>
            <ul><li>3D modelling of a ropeway gondola and chassis; design of the driving mechanism.</li></ul></li>
        </ol>
      </div>
      <div class="reveal">
        <h3 class="tl-title">{ic('cap')}Education</h3>
        <ol class="timeline">
          <li class="tl-item current"><span class="tl-when">Aug 2026 – Present</span><h4>M.S. Mechanical Engineering</h4><p class="tl-org">University of Dayton <span>· Ohio, USA</span></p></li>
          <li class="tl-item"><span class="tl-when">2019 – 2024</span><h4>B.E. Mechanical Engineering</h4><p class="tl-org">Pulchowk Campus, IOE, Tribhuvan University <span>· Lalitpur, Nepal</span></p>
            <ul><li>Thesis: <a href="projects/bamboo-panel-machine.html">bamboo panel manufacturing machine</a>, supervised by Assoc. Prof. Dr. Shree Raj Shakya.</li></ul></li>
          <li class="tl-item"><span class="tl-when">2017 – 2019</span><h4>Higher Secondary (10+2), Science</h4><p class="tl-org">SOS Hermann Gmeiner School <span>· Bhaktapur, Nepal</span></p></li>
        </ol>
        <h3 class="tl-title" style="margin-top:48px">{ic('trophy')}Honours &amp; awards</h3>
        <ul class="awards" style="margin-top:0">
          <li class="award"><span class="award-ico">{ic('trophy')}</span><div><b>1st place, national-level Go-Kart race</b><span>Mechtrix 2080 (2023–24) · SOMAES, IOE Pulchowk</span></div></li>
          <li class="award"><span class="award-ico">{ic('trophy')}</span><div><b>1st place, national-level Go-Kart race</b><span>Mechtrix 2079 (2022–23) · SOMAES, IOE Pulchowk</span></div></li>
          <li class="award"><span class="award-ico">{ic('cube')}</span><div><b>2nd runner-up, BE-level 3D Design Hackathon</b><span>Automatic fin gate · Mechtrix 2080 (2023–24)</span></div></li>
        </ul>
      </div>
    </div>
  </div>
</section>

<!-- ============ SKILLS ============ -->
<section class="section section-alt" id="skills" aria-labelledby="skills-title">
  <div class="container">
    <div class="section-head reveal"><span class="eyebrow">05</span><h2 id="skills-title">Skills</h2>{bolt('b8', 'bolt-bp')}</div>
    <div class="skills">
      <div class="skill-group reveal"><h3>{ic('cube')}Design &amp; CAD</h3><ul class="chips"><li class="chip">SolidWorks</li><li class="chip">AutoCAD</li><li class="chip">Vectric Aspire</li><li class="chip">CorelDRAW</li><li class="chip">Shop drawings</li><li class="chip">3D-printing slicers</li></ul></div>
      <div class="skill-group reveal"><h3>{ic('layers')}Simulation &amp; analysis</h3><ul class="chips"><li class="chip">ANSYS structural</li><li class="chip">ANSYS thermal</li><li class="chip">Impact analysis</li><li class="chip">Python</li><li class="chip">Excel</li><li class="chip">LEAP energy modelling</li></ul></div>
      <div class="skill-group reveal"><h3>{ic('tool')}Fabrication</h3><ul class="chips"><li class="chip">3-axis CNC router</li><li class="chip">CNC laser cutting</li><li class="chip">3D printing</li><li class="chip">Lathe &amp; drilling</li><li class="chip">Welding</li><li class="chip">PCB milling</li><li class="chip">Vinyl cutting</li></ul></div>
      <div class="skill-group reveal"><h3>{ic('flask')}Testing &amp; lab</h3><ul class="chips"><li class="chip">UTM compression testing</li><li class="chip">LCR meter (C, ESR)</li><li class="chip">Laser parameter optimisation</li><li class="chip">Energy audits</li></ul></div>
      <div class="skill-group reveal"><h3>{ic('bolt')}Electronics &amp; control</h3><ul class="chips"><li class="chip">Arduino</li><li class="chip">Sensors &amp; relays</li><li class="chip">Heater control</li><li class="chip">Basic electronics</li></ul></div>
      <div class="skill-group reveal"><h3>{ic('users')}Communication</h3><ul class="chips"><li class="chip">Technical reports</li><li class="chip">Workshop teaching</li><li class="chip">Team projects</li><li class="chip">Training &amp; mentoring</li></ul></div>
    </div>
  </div>
</section>

<!-- ============ CONTACT ============ -->
<section class="section" id="contact" aria-labelledby="contact-title">
  <div class="container">
    <div class="contact-grid">
      <div class="reveal">
        <span class="eyebrow">06</span>
        <h2 id="contact-title" style="font-size:clamp(2rem,4vw,2.75rem);margin:14px 0 16px">Contact</h2>
        <p class="muted" style="font-size:1.06rem">I am looking for PhD positions and mechanical engineering roles or internships. Email is the fastest way to reach me.</p>
        <div class="contact-lines">
          <div class="contact-line"><span class="ico">{ic('mail')}</span><span class="txt"><small>Email</small><a href="mailto:{EMAIL}">{EMAIL}</a></span><button class="copy-btn" type="button" data-copy="{EMAIL}" aria-label="Copy email address">{ic('copy')}Copy</button></div>
          <a class="contact-line" href="{LINKEDIN}" target="_blank" rel="noopener"><span class="ico">{ic('linkedin')}</span><span class="txt"><small>LinkedIn</small><b>Sanjeev Lamichhane</b></span>{ic('arrow')}</a>
          <div class="contact-line"><span class="ico">{ic('pin')}</span><span class="txt"><small>Location</small><b>Dayton, Ohio, USA</b></span></div>
          <a class="contact-line" href="cv.html"><span class="ico">{ic('file')}</span><span class="txt"><small>Résumé</small><b>View or download my CV</b></span>{ic('arrow')}</a>
        </div>
      </div>
      <form class="form reveal" id="contact-form" action="https://api.web3forms.com/submit" method="POST">
        <input type="hidden" name="access_key" value="8a277211-f30a-4a33-b478-68cca48d47ff">
        <input type="hidden" name="subject" value="New message from sanjeevlamichhane.com.np">
        <input type="hidden" name="from_name" value="Portfolio website">
        <input type="checkbox" name="botcheck" class="hp" tabindex="-1" aria-hidden="true">
        <div class="form-row">
          <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" autocomplete="name" required></div>
          <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
        </div>
        <div class="field"><label for="f-topic">I’m getting in touch about</label>
          <select id="f-topic" name="topic"><option>A PhD / research position</option><option>A job or internship</option><option>A collaboration or project</option><option>Something else</option></select></div>
        <div class="field"><label for="f-msg">Message</label><textarea id="f-msg" name="message" required></textarea></div>
        <button class="btn btn-accent" type="submit" style="justify-self:start">Send message {ic('send')}</button>
        <p id="form-status" class="form-status" role="status" aria-live="polite"></p>
      </form>
    </div>
  </div>
</section>
<script type="application/json" id="tour-data">{json.dumps(TOUR, ensure_ascii=False)}</script>
</main>
'''
    out += footer(pre)
    open(R + '/index.html', 'w').write(out)

# ---------------------------------------------------------------- CASE STUDIES
def gallery(items, pre):
    btns = []
    for name, cap in items:
        btns.append(f'<button type="button" data-lightbox data-full="{full(name, pre)}" data-caption="{e(cap)}" data-alt="{e(cap)}">'
                    f'{img(name, "", pre, sizes="(min-width:720px) 250px, 50vw")}<span>{e(cap)}</span></button>')
    return '<div class="gallery">' + ''.join(btns) + '</div>'

LIGHTBOX = f'''<div class="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer">
  <button class="lb-btn lb-close" type="button" aria-label="Close">{ic('x')}</button>
  <button class="lb-btn lb-prev" type="button" aria-label="Previous image">{ic('chev-left')}</button>
  <figure><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="1" height="1"><figcaption></figcaption></figure>
  <button class="lb-btn lb-next" type="button" aria-label="Next image">{ic('chev')}</button>
</div>'''

def figure(name, cap, pre, label=None):
    lab = f'<b>{label}</b>' if label else ''
    return f'<figure class="fig"><div class="fig-media">{img(name, cap, pre, sizes="(min-width:1000px) 760px, 100vw")}</div><figcaption>{lab}{e(cap)}</figcaption></figure>'

def kpis(items):
    return '<div class="kpis">' + ''.join(f'<div class="kpi"><b>{v}</b><span>{l}</span></div>' for v, l in items) + '</div>'

def bullets(items):
    return '<ul class="bullets">' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'

def role_box(items):
    return f'<div class="role-box"><h3>{ic("user")}My role</h3>{bullets(items)}</div>'

PDF_NOTE = {'bamboo-panel-machine': 'The full thesis: design calculations, FEA, drawings and compression test data.',
            'go-kart': 'The design report: material, load cases and FEA results.',
            'lig-supercapacitor': 'The study report: method, measurements and discussion.',
            'fin-gate': 'The design report: structure, mechanisms and design alternatives.'}

def report_cta(p, pre):
    if not p['pdf']:
        return ''
    return f'''<div class="report-cta"><div><h3>Project report (PDF)</h3><p>{PDF_NOTE[p['slug']]}</p></div>
<a class="btn" href="{pre}files/{p['pdf']}" target="_blank" rel="noopener">{ic('download')}Open PDF</a></div>'''

def case_page(p, meta, lead, cover, sections, og_img, cover_cls=''):
    pre = '../'
    toc = ''.join(f'<li><a href="#{sid}">{e(t)}</a></li>' for sid, t, _ in sections)
    body = ''.join(f'<section id="{sid}" aria-labelledby="{sid}-h"><h2 id="{sid}-h">{e(t)}</h2>{c}</section>' for sid, t, c in sections)
    metas = ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in meta)
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CreativeWork", "name": p['title'], "url": f"{SITE}/projects/{p['slug']}.html", "description": p['blurb'],
         "dateCreated": p['when'].split('–')[0].strip(), "creator": {"@id": SITE + "/#person"}, "image": f"{SITE}/{full(og_img)}",
         "keywords": ', '.join(p['tags'])},
        {"@type": "Person", "@id": SITE + "/#person", "name": "Sanjeev Lamichhane", "url": SITE + "/"},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Projects", "item": SITE + "/#projects"},
            {"@type": "ListItem", "position": 3, "name": p['title'], "item": f"{SITE}/projects/{p['slug']}.html"}]}]}
    out = head(f"{p['title']} | Sanjeev Lamichhane", p['blurb'], f"projects/{p['slug']}.html", pre,
               og_image=f'assets/img/og-{p["slug"]}.jpg', jsonld=ld, og_type='article')
    out += header(pre)
    idx = PROJECTS.index(p) + 1
    out += f'''<main id="main">
<section class="cs-hero">
  <div class="container">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a>{ic('chev')}<a href="../index.html#projects">Projects</a>{ic('chev')}<span aria-current="page">{e(p['short'])}</span></nav>
    <span class="eyebrow">Case study · {p['when']}</span>
    <h1>{e(p['title'])}</h1>
    <p class="lead">{lead}</p>
    <dl class="cs-meta">{metas}</dl>
    <div class="cs-cover{cover_cls}">{cover}</div>
  </div>
</section>
<div class="cs-body">
  <div class="container cs-layout">
    <aside class="toc" aria-label="On this page"><p class="toc-h">On this page</p><ol>{toc}</ol></aside>
    <article class="prose">
      {body}
      {report_cta(p, pre)}
      <nav class="pager" aria-label="More projects">
        <a href="{p['prev']['slug']}.html"><small>← Previous project</small><b>{e(p['prev']['title'])}</b></a>
        <a class="next" href="{p['next']['slug']}.html"><small>Next project →</small><b>{e(p['next']['title'])}</b></a>
      </nav>
    </article>
  </div>
</div>
</main>
{LIGHTBOX}
'''
    out += footer(pre, sheet=f'{idx+1} OF {len(PROJECTS)+1}', title=p['short'].upper())
    os.makedirs(R + '/projects', exist_ok=True)
    open(f"{R}/projects/{p['slug']}.html", 'w').write(out)

def cases():
    pre = '../'
    P_ = {p['slug']: p for p in PROJECTS}

    # ---- Bamboo
    p = P_['bamboo-panel-machine']
    case_page(p,
      [('Context', 'B.E. final-year project, IOE Pulchowk'), ('Team', '4 students · supervised by Assoc. Prof. Dr. Shree Raj Shakya'),
       ('My role', 'Mechanism design, FEA, fabrication &amp; testing'), ('Tools', 'SolidWorks, ANSYS, Arduino, UTM')],
      'A scaled-down prototype machine that applies adhesive, forms bamboo mats and hot-presses them into structural panels. The aim was bamboo building panels that can be made locally in Nepal.',
      img('bamboo-082-068', 'The fabricated bamboo panel manufacturing machine', pre, sizes='(min-width:1160px) 1080px, 100vw', eager=True),
      [
       ('overview', 'At a glance', kpis([('45.97 MPa', 'Peak compressive stress, urea-formaldehyde panels'), ('0.31 mm', 'Maximum frame deflection under load (FEA)'),
                                          ('1 jack', 'Standard bottle jack turned into the press by a custom cam–follower'), ('&lt; 65 °C', 'Hydraulic fluid temperature, verified by thermal analysis'),
                                          ('3', 'Adhesives compared in compressive tests'), ('4', 'Process stages: strips → glue → mat → hot press')])
                               + '<p>Bamboo grows fast, is strong for its weight and is widely available in Nepal, but turning it into consistent engineered panels normally needs expensive industrial equipment. Our goal was to design and build a compact machine that covers the core of the process and to test the panels it makes.</p>'),
       ('approach', 'Approach', '<p>The design moved from concept sketches to a full 3D CAD model in SolidWorks, then to finite element analysis before fabrication.</p>'
          + bullets(['<b>Process design:</b> strip preparation, adhesive application, mat formation and hot pressing combined into one machine.',
                     '<b>Structural validation:</b> static structural analysis of the press frame in ANSYS gave a maximum deflection of 0.31 mm and an average von Mises stress of 24.03 MPa, with a local peak of 276.7 MPa. Based on these results, a design with a high factor of safety was chosen for fabrication.',
                     '<b>Thermal validation:</b> a steady-state thermal analysis confirmed that the hydraulic fluid stays below 65 °C while the platens are heated.',
                     '<b>Heating &amp; control:</b> an Arduino-based circuit with temperature sensing and relays to control the heating system.'])
          + figure('bamboo-044-010', 'Full machine model in SolidWorks: adhesive application, mat formation and press in one frame.', pre, 'Fig. 1')
          + figure('bamboo-053-030', 'ANSYS static structural analysis: total deformation of the press frame (maximum 0.31 mm).', pre, 'Fig. 2')),
       ('innovation', 'Key design idea: a curved cam follower', '<p>Instead of buying a hydraulic press, we converted a standard bottle jack into a press. A custom <b>curved cam–follower mechanism</b> gives the follower a tailored motion profile, so the press could be built cheaply with local workshop tools.</p>'
          + figure('bamboo-043-009', 'The curved cam–follower mechanism that drives the bottle-jack press.', pre, 'Fig. 3')
          + '<p>Fabrication happened in several phases. Testing each phase led to design changes in the cam–follower mechanism, the heating system and the adhesive application process.</p>'),
       ('results', 'Results', '<p>Panels were produced with three adhesives (<b>urea formaldehyde</b>, <b>poly synthetic resin</b>, and an <b>alicyclic &amp; ketonic solvent-based adhesive</b>) and tested in compression on a universal testing machine (vertical and horizontal loading).</p>'
          + '<p>Panels bonded with <b>urea formaldehyde</b> showed the highest peak compressive stress: <b>45.97 MPa</b>.</p>'
          + gallery([('bamboo-085-073', 'A finished bamboo panel'), ('bamboo-086-075', 'Compression test on the universal testing machine'), ('bamboo-089-078', 'Test specimen after failure')], pre)),
       ('role', 'My contribution', role_box(['Designed the curved cam–follower that turns a bottle jack into a controlled press.',
                                             'Performed the structural and thermal analyses in ANSYS.',
                                             'Took part in fabrication, assembly and the design changes made during build.',
                                             'Ran strength tests of the panels on the universal testing machine (UTM).'])),
       ('gallery', 'Build gallery', '<p>Select any image to enlarge it. Use the arrow keys to browse.</p>' + gallery([
            ('bamboo-044-010', 'Machine CAD model'), ('bamboo-043-009', 'Cam–follower mechanism'), ('bamboo-053-030', 'ANSYS deformation result'),
            ('bamboo-060-038', 'Heating and control circuit'), ('bamboo-082-068', 'Fabricated machine'), ('bamboo-081-067', 'Machine during fabrication'),
            ('bamboo-083-071', 'Press platens and bed'), ('bamboo-085-073', 'Finished panel'), ('bamboo-086-075', 'UTM compression test')], pre)),
      ], 'bamboo-082-068')

    # ---- Go-kart
    p = P_['go-kart']
    spec = '''<div class="table-wrap"><table class="spec"><thead><tr><th>Load case</th><th class="num">Deformation</th><th class="num">Max. stress</th><th class="num">Factor of safety*</th></tr></thead><tbody>
<tr><td>Static (chassis + engine + driver)</td><td class="num">1.43 mm</td><td class="num">158.3 MPa</td><td class="num">2.91</td></tr>
<tr><td>Front impact (8.33 kN, 60 km/h)</td><td class="num">1.37 mm</td><td class="num">449.8 MPa</td><td class="num">1.02</td></tr>
<tr><td>Rear impact (8.33 kN, 60 km/h)</td><td class="num">3.20 mm</td><td class="num">361.8 MPa</td><td class="num">1.27</td></tr>
<tr><td>Side impact (4.16 kN, 30 km/h)</td><td class="num">0.68 mm</td><td class="num">252.1 MPa</td><td class="num">1.82</td></tr>
</tbody></table></div><p class="muted" style="font-size:14px">*Factor of safety as reported in the design report, relative to the 460 MPa ultimate strength of AISI 1018 (yield strength 250 MPa in the same report). Mesh: 158,768 nodes, 65,375 elements, ANSYS 2020 R1.</p>'''
    specs2 = '''<div class="table-wrap"><table class="spec"><tbody>
<tr><th>Roll cage</th><td>AISI 1018 steel tube, Ø25.4 × 2 mm, 15 kg</td></tr>
<tr><th>Dimensions</th><td>Wheelbase 950 mm · track 825 mm · 1580 × 940 mm · 100 mm ground clearance</td></tr>
<tr><th>Braking</th><td>Rear hydraulic disc, Ø200 mm</td></tr>
<tr><th>Engine</th><td>100 cc Splendor for baseline testing → upgraded to 150 cc TVS Apache mid-league</td></tr>
<tr><th>Adjustability</th><td>Caster/camber angle adjustable within a 15° range; chain-tension adjuster</td></tr>
</tbody></table></div>'''
    case_page(p,
      [('Event', 'Mechtrix national-level Go-Kart race, IOE Pulchowk'), ('Team', '4-member student team'),
       ('My role', 'Chassis design, FEA &amp; fabrication'), ('Tools', 'SolidWorks, ANSYS, welding')],
      'FireBall 2.0 was a high-performance go-kart built for a three-day racing league. We designed the chassis in CAD, verified it under static and impact loads in ANSYS, fabricated it, and changed it between races, including an engine swap on day two.',
      img('gokart-cad', 'CAD model of the FireBall 2.0 go-kart', pre, sizes='(min-width:1160px) 1080px, 100vw', eager=True),
      [
       ('overview', 'At a glance', kpis([('1st ×2', 'Mechtrix national-level race: FireBall 2.0 in 2080 (2023–24), an earlier kart in 2079'), ('85 km/h', 'Top speed after the 150 cc engine upgrade'),
                                          ('2.91', 'Factor of safety under static load'), ('15 kg', 'Roll-cage mass (AISI 1018)'), ('4', 'Load cases simulated in ANSYS'), ('15°', 'Range of adjustable steering geometry')])),
       ('design', 'Design & specifications', '<p>We chose low-cost materials and sized the tubes from the FEA results.</p>' + specs2
          + figure('gokart-007-005', 'Chassis model prepared for analysis.', pre, 'Fig. 1')),
       ('analysis', 'Finite element analysis', '<p>We simulated four load cases on the chassis: static loading, frontal impact, rear impact and side impact. Impact forces came from the impulse–momentum equation for a 100 kg kart and driver stopping in 0.2 s: <b>8.33 kN</b> from 60 km/h for the front and rear impacts, and <b>4.16 kN</b> from 30 km/h for the side impact.</p>' + spec + '<p>Against the 460 MPa ultimate strength, every case keeps a factor of safety above 1, so no load case breaks the frame. Against the 250 MPa yield strength, the static case has a margin of 1.58, the side impact sits at yield, and the front and rear impacts go past it. In those two crashes the tubes would bend locally rather than break.</p>'
          + figure('gokart-009-008', 'Equivalent stress plot from the ANSYS impact analysis.', pre, 'Fig. 2').replace('<div class="fig-media">', '<div class="fig-media">' + bolt('b4', 'bolt-fig'), 1)),
       ('build', 'Fabrication & racing', '<p>The chassis was fabricated in-house. During the league the kart started with a 100 cc Splendor engine for baseline performance, then switched to a 150 cc TVS Apache engine on the second day, which meant changing the engine mounts during the event. Adjustable steering geometry and chain-tension adjustment let us tune handling and reliability between runs.</p>'
          + gallery([('gokart-004-002', 'FireBall 2.0 assembled'), ('gokart-004-003', 'Chassis during fabrication'), ('gokart-007-005', 'Chassis CAD'), ('gokart-009-008', 'ANSYS stress result')], pre)),
       ('results', 'Results', bullets(['<b>1st place</b> at the Mechtrix 2080 (2023–24) national-level Go-Kart race with FireBall 2.0, reaching <b>85 km/h</b>. Mechtrix years are in the Nepali calendar.',
                                        '<b>1st place</b> the year before (Mechtrix 2079, 2022–23) with a chassis built around a 180 cc Bajaj Pulsar engine (75 km/h).',
                                        'Design report and FEA documented as “Design and Analysis of Go-Kart using Finite Element Method”.'])),
       ('role', 'My contribution', role_box(['Engineered a chassis able to carry the more powerful 150 cc engine.',
                                             'Performed static and impact structural analysis of the chassis in ANSYS.',
                                             'Implemented the adjustable camber angle and chain-adjustment features.',
                                             'Fabricated the chassis together with the team.'])),
      ], 'gokart-cad')

    # ---- Injection molding
    p = P_['injection-molding-machine']
    compare = f'''<div class="compare" style="--pos:50%">
  {img('inj-render', 'Rendered design', pre, sizes='560px', cls='before')}
  {img('inj-built', 'Finished machine', pre, sizes='560px', cls='after')}
  <span class="compare-label l">Design (render)</span><span class="compare-label r">Built machine</span>
  <div class="compare-handle" aria-hidden="true"></div>
  <input type="range" min="0" max="100" value="50" aria-label="Drag to compare the rendered design with the built machine">
</div><p class="muted" style="text-align:center;font-size:14px">Drag the slider to compare the SolidWorks render with the finished machine.</p>'''
    case_page(p,
      [('Context', 'Fablab Nepal'), ('Based on', 'Open-source Plasticpreneur design'),
       ('My role', 'Design, shop drawings, CNC fabrication, wiring, assembly &amp; testing'), ('Tools', 'SolidWorks, Vectric Aspire, CNC router')],
      'A manual plastic injection molding machine based on the open Plasticpreneur design. I modelled the complete machine in SolidWorks, prepared shop drawings for the metal parts, cut the wooden frame on a CNC router, and integrated the heating, electrical and control components.',
      f'<video controls preload="none" playsinline poster="{pre}assets/img/cnc-poster-478.webp" width="478" height="456" aria-label="CNC router cutting the plywood frame parts"><source src="{pre}assets/video/cnc-routing.webm" type="video/webm"><source src="{pre}assets/video/cnc-routing.mp4" type="video/mp4"></video>',
      [
       ('overview', 'At a glance', kpis([('18 mm', 'Plywood frame parts, CNC-routed from my toolpaths'), ('3-axis', 'CNC router used to cut the frame'), ('5', 'Stages I covered: CAD, shop drawings, CNC cutting, wiring, assembly')])
          + compare),
       ('design', 'Design', '<p>The machine was modelled part by part in SolidWorks, assembled to check fit, and rendered to review proportions and appearance before anything was cut.</p>'
          + f'<figure class="fig"><div class="fig-media">{loop_video("injection-loop", "", "Animation of the injection molding machine design", pre)}</div><figcaption>Animation of the machine design.</figcaption></figure>'
          + figure('inj-sketch', 'Dimensioned SolidWorks sketch of the frame profile.', pre, 'Fig. 1')
          + figure('inj-assembly', 'Complete machine assembly in SolidWorks.', pre, 'Fig. 2')
          + figure('inj-metal', 'Metal sub-assembly: barrel, nozzle, heater block and screw drive.', pre, 'Fig. 3')),
       ('fabrication', 'Fabrication', '<p>Toolpaths for the plywood parts were generated in Vectric Aspire and cut on a 3-axis CNC router. Metal parts were made from my shop drawings, then everything was assembled together with the heater, electrical box and controls.</p>'
          + figure('inj-toolpath', 'CNC toolpaths for the plywood parts in Vectric Aspire.', pre, 'Fig. 4')
          + figure('inj-built', 'The finished machine with its control box, heater and handwheel.', pre, 'Fig. 5')),
       ('role', 'My contribution', role_box(['Designed the complete machine in SolidWorks, ready for fabrication.',
                                             'Prepared shop drawings for the metal parts and CNC-cut the wooden components for precise assembly.',
                                             'Integrated the heating, electrical and control components.',
                                             'Assembled and tested the machine for reliable operation.'])),
       ('gallery', 'Gallery', '<p>Select any image to enlarge it.</p>' + gallery([
            ('inj-sketch', 'Frame sketch'), ('inj-assembly', 'Full assembly'), ('inj-metal', 'Metal sub-assembly'),
            ('inj-render', 'Final render'), ('inj-toolpath', 'CNC toolpaths'), ('inj-built', 'Finished machine')], pre)),
      ], 'inj-built', ' dark')

    # ---- LIG
    p = P_['lig-supercapacitor']
    rows = [dict(name='HCl', plain='Hydrochloric acid', type='Acidic', C=315, A=129, ESR=6.37),
            dict(name='H₂SO₄', plain='Sulfuric acid', type='Acidic', C=263, A=107, ESR=1.35),
            dict(name='NaOH', plain='Sodium hydroxide', type='Basic', C=268, A=109, ESR=5.56),
            dict(name='Na₂SO₄', plain='Sodium sulfate', type='Neutral', C=122, A=50, ESR=10.02),
            dict(name='NaCl', plain='Sodium chloride', type='Neutral', C=30, A=12, ESR=25.63),
            dict(name='NaHCO₃', plain='Sodium bicarbonate', type='Weak base', C=12, A=5, ESR=15.32)]
    data = {'metrics': {'A': {'unit': 'µF/cm²', 'note': 'Areal capacitance (higher is better). Acidic electrolytes and NaOH store the most charge.'},
                        'ESR': {'unit': 'Ω', 'note': 'Equivalent series resistance at 100 kHz (lower is better). H₂SO₄ has by far the lowest internal resistance.'}},
            'rows': rows}
    table = ''.join(f'<tr><td>{r["name"]}</td><td>{r["type"]}</td><td class="num">{r["C"]}</td><td class="num">{r["A"]}</td><td class="num">{r["ESR"]}</td></tr>' for r in rows)
    chart = f'''<div class="chart-card" data-chart>
  <div class="chart-head"><h3>Performance by electrolyte (1 M)</h3>
    <div class="seg" role="group" aria-label="Choose metric"><button type="button" data-metric="A" aria-pressed="true">Areal capacitance</button><button type="button" data-metric="ESR" aria-pressed="false">ESR</button></div></div>
  <div class="bars"></div>
  <p class="chart-note"></p>
  <details class="data"><summary>Show data table</summary><div class="table-wrap"><table class="spec"><thead><tr><th>Electrolyte</th><th>Type</th><th class="num">Device C (µF)</th><th class="num">Areal C (µF/cm²)</th><th class="num">ESR (Ω)</th></tr></thead><tbody>{table}</tbody></table></div>
  <p class="muted" style="font-size:13.5px">Device area 2.45 cm². Capacitance and ESR measured at 100 kHz with an LCR meter.</p></details>
  <script type="application/json">{json.dumps(data, ensure_ascii=False)}</script>
</div>'''
    case_page(p,
      [('Context', 'Independent research study'), ('Team', 'Solo project'),
       ('My role', 'Laser optimisation, fabrication, testing &amp; analysis'), ('Equipment', 'GCC Mercury III 60 W CO₂ laser, LCR meter')],
      'Laser-induced graphene (LIG) can be written directly onto polymer film with a CO₂ laser, without chemical processing. I fabricated LIG supercapacitors on polyimide tape and compared how six aqueous electrolytes change their capacitance and internal resistance.',
      img('lig-fabricated', 'LIG supercapacitor electrodes fabricated on polyimide tape', pre, sizes='(min-width:1160px) 1080px, 100vw', eager=True),
      [
       ('overview', 'At a glance', kpis([('129 µF/cm²', 'Highest areal capacitance (1 M HCl)'), ('1.35 Ω', 'Lowest ESR (1 M H₂SO₄)'), ('6', 'Electrolytes compared: acidic, basic, neutral'),
                                          ('60 W', 'CO₂ laser used to write the graphene'), ('150 µm', 'Polyimide substrate (3 laminated layers)'), ('100 kHz', 'Measurement frequency for capacitance and ESR')])),
       ('method', 'Method', bullets(['<b>Substrate:</b> 50 µm polyimide tape laminated in three layers (150 µm).',
                                      '<b>Laser optimisation:</b> power, speed and defocus tuned on a GCC Mercury III 60 W CO₂ laser, checking surface morphology at 30× magnification for porosity and uniformity without damaging the substrate.',
                                      '<b>Electrodes:</b> interdigitated patterns designed in SolidWorks and CorelDRAW and laser-written into porous, conductive graphene.',
                                      '<b>Assembly:</b> electrolyte-soaked cellulose separators between the electrodes, copper-tape contacts.',
                                      '<b>Testing:</b> capacitance and equivalent series resistance (ESR) measured with an LCR meter at 100 kHz, after shorting each device for 15 minutes.'])
          + gallery([('lig-008-003', 'GCC Mercury III CO₂ laser'), ('lig-009-005', 'Laser parameter settings'), ('lig-006-001', 'LIG surface under magnification'),
                     ('lig-010-007', 'Fabricated electrode sets'), ('lig-012-008', 'Measuring a device'), ('lig-013-009', 'Electrical test set-up')], pre)),
       ('results', 'Results', '<p>Use the toggle to switch between capacitance and ESR.</p>' + chart
          + '<p>HCl gave the highest capacitance and H₂SO₄ by far the lowest ESR, consistent with the high mobility of H⁺ ions in the porous LIG network. NaOH matched the acids on capacitance. Neutral salts and the weak base NaHCO₃ stored far less charge and had higher resistance.</p>'),
       ('takeaways', 'Takeaways & next steps', bullets(['Electrolyte choice changes capacitance by more than an order of magnitude on identical electrodes.',
                                      'Laser parameters directly control conductivity, mechanical stability and porosity, and therefore performance.',
                                      'Limitations: only 1 M aqueous electrolytes, one laser system and a fixed device geometry; long-term cycling was not tested.',
                                      'Capacitance was measured at 100 kHz. At that frequency the ions reach only part of the porous graphene, so the values are far below published LIG figures, which come from cyclic voltammetry or charge–discharge tests at low rates and are usually in mF/cm². The comparison between electrolytes still holds, because every device was measured the same way.',
                                      'Recommended next steps: other concentrations and mixed electrolytes, non-aqueous and ionic-liquid electrolytes for a wider voltage window, long-term cycling, other laser settings, and larger or flexible/wearable devices.'])),
       ('role', 'My contribution', role_box(['Optimised the laser parameters for producing graphene.', 'Fabricated LIG electrodes on polyimide tape.',
                                             'Assembled supercapacitors with acidic, basic and neutral aqueous electrolytes.', 'Measured, compared and wrote up their performance.'])),
      ], 'lig-fabricated')

    # ---- Gate
    p = P_['fin-gate']
    case_page(p,
      [('Context', 'BE-level 3D Design Hackathon, Mechtrix 2080'), ('Result', '2nd runner-up'),
       ('My role', 'Design &amp; CAD'), ('Tools', 'SolidWorks, motion study')],
      'An automatic gate designed to take up as little space as possible. Its interlocking fins fold vertically into the pillars, and a mirrored weight-balance mechanism means the drive only has to overcome friction.',
      loop_video('gate-loop', 'gate-loop-poster', 'Animation of the fin gate opening and closing', pre),
      [
       ('overview', 'At a glance', kpis([('2nd runner-up', 'BE-level 3D Design Hackathon'), ('4 × 5', 'Symmetric wings, five fin panels each'), ('≈ 0', 'Net lifting force: the motor overcomes only friction'),
                                          ('90°', 'Outermost fin rotation from closed to open'), ('2', 'Hinges per panel for lateral rigidity'), ('1–2', 'Actuators: motor, linear, hydraulic or pneumatic')])),
       ('structure', 'Structure', '<p>The gate has four wings and is symmetric both horizontally and vertically. Each wing is made of five square-tube panels that rotate about a single shaft, supported by two bushes 13 cm apart for lateral rigidity.</p>'
          + figure('gate-015-023', 'Front view of the closed gate.', pre, 'Fig. 1')),
       ('mechanisms', 'Mechanisms', bullets(['<b>Interlocking:</b> tubes are bent out of plane so neighbouring panels cross over each other, which adds strength without adding thickness.',
                                              '<b>Linkage:</b> connects all panels so they move uniformly and smoothly while opening and closing.',
                                              '<b>Two-hinge design:</b> increases lateral rigidity compared with a single hinge, with no extra space except around the shaft.',
                                              '<b>Weight balance:</b> the upper and lower fins mirror each other and are tied by a chain-and-pulley, so their weights cancel during rotation.',
                                              '<b>Drive &amp; lock:</b> one or two actuators; an electronic lock holds the folded panels; motor disengagement allows manual use.'])
          + gallery([('gate-008-012', 'Interlocking panels'), ('gate-012-019', 'Panels folding about the shaft'), ('gate-010-015', 'Two-hinge detail'),
                     ('gate-017-025', 'Motor and gear drive'), ('gate-014-022', 'Alternative fin pattern'), ('gate-022-028', 'Isometric view')], pre)),
       ('role', 'My contribution', role_box(['Designed the gate structure, interlocking panels and weight-balanced mechanism in SolidWorks.',
                                             'Compared alternative fin patterns and drive options for ease of manufacture and maintenance.',
                                             'Presented the design at the Mechtrix 2080 BE-level 3D Design Hackathon, winning 2nd runner-up.'])),
      ], 'gate-015-023', ' narrow')

# ---------------------------------------------------------------- CV page
def cv():
    pre = ''
    out = head('Résumé | Sanjeev Lamichhane, Mechanical Engineer', 'One-page résumé of Sanjeev Lamichhane, M.S. Mechanical Engineering student and graduate research assistant at the University of Dayton.', 'cv.html', pre,
               jsonld={"@context": "https://schema.org", **PERSON})
    out += header(pre)
    out += f'''<main id="main" class="cv">
  <span class="eyebrow">Résumé {bolt('b6', 'bolt-inline')}</span>
  <h1 style="margin-top:12px">Sanjeev Lamichhane</h1>
  <p class="hero-role" style="margin:8px 0 10px">Mechanical Engineer <span>· M.S. student &amp; Graduate Research Assistant, University of Dayton</span></p>
  <div class="cv-contact"><span>Dayton, Ohio, USA</span><a class="link" href="mailto:{EMAIL}">{EMAIL}</a><a class="link" href="{SITE}">sanjeevlamichhane.com.np</a><a class="link" href="{LINKEDIN}">LinkedIn</a></div>
  <div class="cv-actions"><button class="btn btn-primary btn-sm" type="button" onclick="window.print()">{ic('printer')}Print / save as PDF</button><a class="btn btn-ghost btn-sm" href="files/Sanjeev_Lamichhane_CV.pdf" target="_blank" rel="noopener">{ic('download')}Download PDF</a></div>

  <h2>Education</h2>
  <div class="cv-item"><div class="row"><b>M.S. Mechanical Engineering, University of Dayton, Ohio, USA</b><span class="when">Aug 2026 – Present</span></div></div>
  <div class="cv-item"><div class="row"><b>B.E. Mechanical Engineering, Pulchowk Campus, IOE, Tribhuvan University</b><span class="when">2019 – 2024</span></div>
    <ul><li>Aggregate 75.44%. Thesis: design and fabrication of a manufacturing machine for bamboo panel production (supervisor: Assoc. Prof. Dr. Shree Raj Shakya).</li></ul></div>
  <div class="cv-item"><div class="row"><b>Higher Secondary (10+2), Science, SOS Hermann Gmeiner School, Bhaktapur</b><span class="when">2017 – 2019</span></div></div>

  <h2>Experience</h2>
  <div class="cv-item"><div class="row"><b>Graduate Research Assistant, University of Dayton</b><span class="when">Aug 2026 – Present</span></div>
    <ul><li>Research assistantship alongside M.S. studies in Mechanical Engineering.</li></ul></div>
  <div class="cv-item"><div class="row"><b>Technical Assistant, Design &amp; Fabrication, Fablab Nepal</b><span class="when">Apr 2025 – Apr 2026</span></div>
    <ul><li>CAD design and modelling in SolidWorks, Vectric Aspire, CorelDRAW and slicers.</li>
        <li>Prepared jobs for and ran the CNC laser cutter, 3-axis CNC router, 3D printers, vinyl cutter and PCB mill.</li>
        <li>Designed and built an injection molding machine (SolidWorks design, shop drawings, CNC fabrication, electrical integration).</li>
        <li>Trained teachers and students in 3D printing, laser cutting and basic electronics.</li></ul></div>
  <div class="cv-item"><div class="row"><b>Mechanical Engineer, Multiscope Solution Pvt. Ltd.</b><span class="when">Jun 2024 – Apr 2025</span></div>
    <ul><li>Government energy projects (Nepal's AEPC and WECS): Municipal Energy Plans for the shift from traditional fuels to modern energy, with energy modelling and GHG projections.</li>
        <li>Performed energy audits and contributed to the national Energy Audit Guidelines (2024).</li></ul></div>
  <div class="cv-item"><div class="row"><b>Design &amp; Modelling Intern, Ropeway Nepal</b><span class="when">Oct – Dec 2023</span></div>
    <ul><li>3D modelling of a ropeway gondola and chassis; design of the driving mechanism.</li></ul></div>

  <h2>Selected projects</h2>
  <div class="cv-item"><div class="row"><b><a class="link" href="projects/bamboo-panel-machine.html">Bamboo Panel Manufacturing Machine</a>, B.E. thesis</b><span class="when">2023 – 2024</span></div>
    <ul><li>Converted a bottle jack into a press with a custom curved cam–follower; structural and thermal FEA in ANSYS; UTM compression testing: 45.97 MPa peak stress (urea formaldehyde).</li></ul></div>
  <div class="cv-item"><div class="row"><b><a class="link" href="projects/go-kart.html">FireBall 2.0 Go-Kart</a></b><span class="when">2023 – 2024</span></div>
    <ul><li>Chassis for a 150 cc engine (85 km/h); static and impact FEA in ANSYS; adjustable camber and chain tension. 1st place, Mechtrix 2080 (2023–24); my earlier kart won Mechtrix 2079 (2022–23).</li></ul></div>
  <div class="cv-item"><div class="row"><b><a class="link" href="projects/lig-supercapacitor.html">Laser-Induced Graphene Supercapacitors</a></b><span class="when">2025</span></div>
    <ul><li>Optimised CO₂-laser parameters; fabricated LIG electrodes on polyimide; compared six electrolytes: 129 µF/cm² (HCl), 1.35 Ω ESR (H₂SO₄).</li></ul></div>
  <div class="cv-item"><div class="row"><b><a class="link" href="projects/injection-molding-machine.html">Injection Molding Machine</a>, Fablab Nepal</b><span class="when">2025</span></div>
    <ul><li>Modelled the full machine in SolidWorks, made shop drawings for the metal parts, CNC-routed the 18 mm plywood frame and wired the heater and controls.</li></ul></div>
  <div class="cv-item"><div class="row"><b><a class="link" href="projects/fin-gate.html">Automatic Fin Gate</a>, 2nd runner-up, 3D Design Hackathon</b><span class="when">2024</span></div>
    <ul><li>Folding-fin gate with mirrored upper and lower fins tied by chain and pulley, so their weights cancel and the drive only overcomes friction.</li></ul></div>
  <div class="cv-item"><div class="row"><b>SuffoSafe, automatic bathroom smoke evacuation system</b></div>
    <ul><li>Detects smoke and vapour build-up and ventilates the room automatically.</li></ul></div>

  <h2>Honours &amp; awards</h2>
  <div class="cv-item"><ul style="margin-left:18px">
    <li>1st place, national-level Go-Kart race, Mechtrix 2080 (2023–24), SOMAES, IOE Pulchowk</li>
    <li>1st place, national-level Go-Kart race, Mechtrix 2079 (2022–23), SOMAES, IOE Pulchowk</li>
    <li>2nd runner-up, BE-level 3D Design Hackathon (automatic gate), Mechtrix 2080 (2023–24)</li></ul></div>

  <h2>Skills</h2>
  <div class="cv-item"><ul style="margin-left:18px">
    <li><b>Software:</b> SolidWorks, ANSYS, AutoCAD, Python, Vectric Aspire, CorelDRAW, 3D-printing slicers, LEAP, Excel</li>
    <li><b>Machining &amp; fabrication:</b> lathe, drilling, CNC router, CNC laser cutter, power cutter, welding, PCB milling</li>
    <li><b>Testing:</b> UTM compression testing, LCR measurements, energy audits</li></ul></div>
</main>
'''
    out += footer(pre, title='RÉSUMÉ')
    open(R + '/cv.html', 'w').write(out)

# ---------------------------------------------------------------- 404, redirect, robots, sitemap, llms
# ---------------------------------------------------------------- playground page
def playground():
    pre = ''
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "@id": SITE + "/playground.html#page", "url": SITE + "/playground.html",
         "name": "Playground: engineering mini-games by Sanjeev Lamichhane", "isPartOf": {"@id": SITE + "/#site"}, "author": {"@id": SITE + "/#person"}},
        {"@type": "ItemList", "name": "Engineering mini-games", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "item": {"@type": "VideoGame", "name": g['title'], "description": g['pitch'], "genre": g['kind'],
             "gamePlatform": "Web browser", "url": f"{SITE}/playground.html#{g['id']}", "author": {"@id": SITE + "/#person"}}} for i, g in enumerate(GAMES)]},
        PERSON]}
    out = head('Playground: engineering mini-games | Sanjeev Lamichhane',
               'Eleven browser games by Sanjeev Lamichhane, from a quiz with a twist and quick one-thumb games to a rocket on real orbits and a live bridge solver.',
               'playground.html', pre, og_image='assets/img/og-playground.jpg', jsonld=ld)
    out += header(pre, page='playground')
    def card(g):
        foot = (f'<a class="game-proj" href="projects/{g["proj"][0]}.html">Based on: {e(g["proj"][1])}</a>' if g['proj']
                else '<span class="game-proj fun-tag">No engineering needed</span>' if g.get('fun') else f'<span class="game-proj">{e(g.get("note", ""))}</span>')
        return f'''
      <article class="game-card reveal{' fun' if g.get('fun') else ''}" id="{g['id']}">
        <button class="game-open" type="button" data-game="{g['id']}" aria-label="Play {e(g['title'])}"><span class="teaser-art">{art(g['art'])}</span></button>
        <div class="game-body">
          <div class="game-meta"><span>{g['kind']}</span><span>{g['time']}</span><span class="game-best" data-best="{g['id']}"></span><span class="game-stars" data-stars="{g['id']}" hidden></span></div>
          <h2 class="game-title">{e(g['title'])}</h2>
          <p>{e(g['pitch'])}</p>
          <div class="game-foot"><button class="btn btn-primary btn-sm" type="button" data-game="{g['id']}">{ic('play')}Play</button>
            {foot}</div>
        </div>
      </article>'''
    fun_cards = ''.join(card(g) for g in GAMES if g.get('fun'))
    cards = ''.join(card(g) for g in GAMES if not g.get('fun'))
    out += f'''<main id="main">
<section class="pg-hero">
  <div class="container">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a>{ic('chev')}<a href="extras.html">Extras</a>{ic('chev')}<span aria-current="page">Playground</span></nav>
    <span class="eyebrow">{ic('gamepad')}Playground</span>
    <h1>Engineering <span class="name-accent">mini-games</span></h1>
    <p class="lead">Eleven small games, every level open. Start with the quiz. The quick games need no engineering, and the engineering ones run real physics.</p>
    <div class="pg-progress" aria-live="polite">
      <div class="pg-rank"><small>Your rank</small><b><span data-player></span><span data-rank>Intern</span></b></div>
      <div class="pg-meter"><span class="pg-bar"><i data-rank-bar></i></span><small><span data-total>0</span> stars · <span data-next-rank></span></small></div>
    </div>
    <div class="pg-chips"><span>{ic('star')}Every level open, pick any</span><span>{ic('gamepad')}Keyboard and touch</span><span>{ic('hex')}Hidden bolts: find all 8 {bolt('b7', 'bolt-inline')}</span></div>
  </div>
</section>
<section class="section pg-list" aria-label="Games">
  <div class="container">
    <article class="pg-feature reveal" aria-labelledby="pg-feature-h">
      <button class="game-open" type="button" data-game="quiz" aria-label="Play Engineer's Quiz"><span class="teaser-art">{art('quiz')}</span></button>
      <div>
        <span class="pg-feature-badge">{ic('star')}Start here</span>
        <h2 id="pg-feature-h">Engineer's Quiz</h2>
        <p>Short sets of questions, some with a twist and some where your first instinct is right. From kettles and pharaohs to bolts and bridges that catch out professors. One set has no engineering at all. No maths, no timer, and every answer comes with the reason.</p>
        <ul class="pg-feature-sets"><li>Everyday physics</li><li>General knowledge</li><li>Energy at home</li><li>Heat and pressure</li><li>Forces</li><li>Factory energy</li><li>My projects</li><li>Trips up engineers</li><li>Even professors</li></ul>
        <button class="btn btn-light btn-sm" type="button" data-game="quiz">{ic('play')}Play the quiz</button>
      </div>
    </article>
    <h2 class="pg-sub">Quick games for everyone <small>30 seconds, one thumb</small></h2>
    <div class="games games-fun">{fun_cards}
    </div>
    <h2 class="pg-sub">Engineering games <small>real physics, Easy to Expert</small></h2>
    <div class="games">{cards}
    </div>
    <p class="muted pg-note">Want the serious version? <a class="link" href="cv.html">Read the résumé</a> or <a class="link" href="index.html#projects">browse the projects</a>.</p>
  </div>
</section>
</main>
<dialog class="stage" id="stage" aria-labelledby="stage-title" data-form-key="8a277211-f30a-4a33-b478-68cca48d47ff">
  <div class="stage-in">
    <div class="stage-head">
      <div><span class="stage-kind" id="stage-kind"></span><h2 id="stage-title">Game</h2></div>
      <div class="stage-hud" id="stage-hud" aria-live="polite"></div>
      <button class="icon-btn stage-snd" id="stage-sound" type="button" aria-pressed="false" aria-label="Sound off. Turn sound on">{ic('sound')}</button>
      <button class="icon-btn stage-x" type="button" data-close aria-label="Close game">{ic('x')}</button>
    </div>
    <div class="stage-view" id="stage-view"></div>
    <div class="stage-bar">
      <div class="stage-ctrl" id="stage-ctrl"></div>
      <details class="stage-help" id="stage-help"><summary>How to play</summary><div id="stage-info"></div></details>
      <button class="stage-hi" id="stage-hi" type="button">{ic('chat')}Say hi</button>
      <a class="stage-proj" id="stage-proj" href="index.html">See the real project {ic('arrow')}</a>
    </div>
  </div>
</dialog>
<script type="application/json" id="games-data">{json.dumps([dict(id=g['id'], title=g['title'], kind=g['kind'], proj=f"projects/{g['proj'][0]}.html" if g['proj'] else "", label=g['proj'][1] if g['proj'] else "", max=g.get('max', 0)) for g in GAMES], ensure_ascii=False)}</script>
'''
    out += footer(pre, sheet='2 OF 2', title='PLAYGROUND')
    out = out.replace('</body>', f'<script src="assets/js/play/core.js?v={VERSION}" defer></script>\n</body>')
    open(R + '/playground.html', 'w').write(out)

def extras():
    pre = ''
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "@id": SITE + "/extras.html#page", "url": SITE + "/extras.html",
         "name": "Extras: games and study notes by Sanjeev Lamichhane", "isPartOf": {"@id": SITE + "/#site"}, "author": {"@id": SITE + "/#person"}},
        PERSON]}
    out = head('Extras: games and study notes | Sanjeev Lamichhane',
               'Extras by Sanjeev Lamichhane: eleven browser games with real engineering physics, and interactive study notes on data centers for mechanical engineers.',
               'extras.html', pre, og_image='assets/img/og-playground.jpg', jsonld=ld)
    out += header(pre, page='extras')
    items = [
        ('playground.html', 'quiz', 'Games · 11 to play', 'Playground', 'A quiz with a twist, three quick games for anyone and eight games that run real engineering physics: orbits, a bridge solver, gears and more.', 'Play'),
        ('notes/data-centers.html', 'rack', 'Study notes · interactive', 'Data centers for mechanical engineers', 'My notes on heat, cooling, power, grid, buildings, rules, reliability and cost of data centers, with figures to change and questions to check yourself.', 'Open the notes'),
    ]
    cards = ''.join(f'''
      <article class="game-card reveal">
        <a class="game-open" href="{h}" tabindex="-1" aria-hidden="true"><span class="teaser-art">{art(a)}</span></a>
        <div class="game-body">
          <div class="game-meta"><span>{k}</span></div>
          <h2 class="game-title"><a href="{h}">{e(ti)}</a></h2>
          <p>{e(d)}</p>
          <div class="game-foot"><a class="btn btn-primary btn-sm" href="{h}">{e(go)} {ic('arrow')}</a></div>
        </div>
      </article>''' for h, a, k, ti, d, go in items)
    out += f'''<main id="main">
<section class="pg-hero">
  <div class="container">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a>{ic('chev')}<span aria-current="page">Extras</span></nav>
    <span class="eyebrow">{ic('grid')}Extras</span>
    <h1>Extras, <span class="name-accent">for fun and study</span></h1>
    <p class="lead">Things I made alongside my engineering work: small browser games and my study notes. The main portfolio is on the <a class="link" href="index.html">home page</a>.</p>
  </div>
</section>
<section class="section pg-list" aria-label="Extras">
  <div class="container">
    <div class="games extras-grid">{cards}
    </div>
    <p class="muted pg-note">The study notes were built with AI tools and checked by me.</p>
  </div>
</section>
</main>
'''
    out += footer(pre, title='EXTRAS')
    open(R + '/extras.html', 'w').write(out)

def misc():
    out = head('Page not found | Sanjeev Lamichhane', 'This page does not exist.', '404.html', '/')
    out = out.replace('<link rel="canonical" href="https://sanjeevlamichhane.com.np/404.html">', '<meta name="robots" content="noindex">')
    out += header('/')
    out += f'''<main id="main" class="nf"><div><span class="eyebrow">Error 404 {bolt('b5', 'bolt-inline')}</span><h1>Page not found</h1>
<p class="lead muted" style="max-width:520px;margin:16px auto 28px">This page does not exist or has moved.</p>
<a class="btn btn-primary" href="/">{ic('arrow-left')}Back to home</a></div></main>'''
    out += footer('/')
    open(R + '/404.html', 'w').write(out)

    redir = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Injection Molding Machine (moved)</title>
<link rel="canonical" href="{SITE}/projects/injection-molding-machine.html">
<meta http-equiv="refresh" content="0; url=../projects/injection-molding-machine.html">
<meta name="robots" content="noindex"></head>
<body><p>This page has moved to <a href="../projects/injection-molding-machine.html">the new Injection Molding Machine case study</a>.</p>
<script>location.replace("../projects/injection-molding-machine.html");</script></body></html>
'''
    open(R + '/Injection/Injection.html', 'w').write(redir)

    open(R + '/robots.txt', 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
    urls = [('', '1.0'), ('cv.html', '0.8'), ('playground.html', '0.6')] + [(f'projects/{p["slug"]}.html', '0.8') for p in PROJECTS] + [('extras.html', '0.5'), ('notes/data-centers.html', '0.4')]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sm += ''.join(f'  <url><loc>{SITE}/{u}</loc><lastmod>{datetime.date.today().isoformat()}</lastmod><priority>{pr}</priority></url>\n' for u, pr in urls)
    sm += '</urlset>\n'
    open(R + '/sitemap.xml', 'w').write(sm)

    llms = f'''# Sanjeev Lamichhane

> Mechanical engineer. M.S. student in Mechanical Engineering and Graduate Research Assistant at the University of Dayton (Dayton, Ohio, USA), since August 2026. Works across machine design, finite element analysis (ANSYS), digital fabrication (CNC, laser, 3D printing) and materials/energy research. Seeking PhD positions; also open to research collaborations and mechanical engineering roles and internships.

Contact: {EMAIL} · LinkedIn: {LINKEDIN}

## Summary
- Education: M.S. Mechanical Engineering, University of Dayton (2026–present); B.E. Mechanical Engineering, Pulchowk Campus, IOE, Tribhuvan University, Nepal (2019–2024).
- Experience: Graduate Research Assistant, University of Dayton (Aug 2026–present); Technical Assistant, Design & Fabrication, Fablab Nepal (Apr 2025–Apr 2026); Mechanical Engineer (energy audits, municipal energy planning), Multiscope Solution Pvt. Ltd. (Jun 2024–Apr 2025); Design & Modelling Intern, Ropeway Nepal (Oct–Dec 2023).
- Awards: 1st place, national-level Go-Kart race, Mechtrix 2079 (2022-23) and Mechtrix 2080 (2023-24), IOE Pulchowk; 2nd runner-up, BE-level 3D Design Hackathon, Mechtrix 2080.
- Skills: SolidWorks, ANSYS (structural, thermal, impact), AutoCAD, Python, Vectric Aspire, CorelDRAW, LEAP; CNC router, CNC laser, 3D printing, welding, lathe, PCB milling; UTM testing, LCR measurements, energy audits.
- Research interests: machine design and mechanisms; simulation-driven design; sustainable materials and manufacturing (bamboo composites); energy storage (laser-induced graphene supercapacitors) and energy systems.

## Projects
- [Bamboo Panel Manufacturing Machine]({SITE}/projects/bamboo-panel-machine.html): B.E. thesis. Prototype machine for adhesive application, mat formation and hot pressing of bamboo panels; curved cam–follower converts a bottle jack into a press; ANSYS structural (24.02 MPa avg von Mises, 0.31 mm max deflection) and thermal analysis; urea-formaldehyde panels reached 45.971 MPa peak compressive stress.
- [FireBall 2.0 Go-Kart]({SITE}/projects/go-kart.html): Chassis designed and analysed in ANSYS for static and impact loads; 150 cc engine, 85 km/h; 1st place at the Mechtrix 2080 (2023-24) national-level Go-Kart race; an earlier kart won Mechtrix 2079.
- [Laser-Induced Graphene Supercapacitors]({SITE}/projects/lig-supercapacitor.html): CO₂-laser-written graphene electrodes on polyimide; six 1 M aqueous electrolytes compared; HCl highest areal capacitance (129 µF/cm²), H₂SO₄ lowest ESR (1.35 Ω).
- [Injection Molding Machine]({SITE}/projects/injection-molding-machine.html): Plasticpreneur-based manual injection molder designed in SolidWorks, CNC-routed plywood frame, heating and controls integrated, built at Fablab Nepal (2025).
- [Automatic Vertical Fin Gate]({SITE}/projects/fin-gate.html): Space-saving gate with interlocking folding fins and a weight-balance mechanism; 2nd runner-up, 3D Design Hackathon.

## Pages
- [Home]({SITE}/)
- [Résumé]({SITE}/cv.html) (PDF: {SITE}/files/Sanjeev_Lamichhane_CV.pdf)
- [Extras]({SITE}/extras.html): a separate page that groups the games and the study notes below.
- [Playground]({SITE}/playground.html): eleven browser mini-games: three quick games for anyone (Crane Stack, Drone Dash, Gear Merge) and eight engineering games (rocket orbital mechanics, bridge builder with a live truss solver, counter-intuitive quiz in nine sets including one general knowledge set, gear train puzzle, fin gate balance, go-kart time trial, bamboo hot press, hydraulic pipes).
- [Study notes: Data centers for mechanical engineers]({SITE}/notes/data-centers.html): Sanjeev's interactive study notes on data center heat, cooling, power, grid, buildings, rules, reliability and cost, built with AI tools and checked by Sanjeev.
'''
    open(R + '/llms.txt', 'w').write(llms)

    fav = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0a66c2"/><text x="32" y="42" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="27" font-weight="700" letter-spacing="-1" fill="#ffffff">SL</text><rect x="14" y="48" width="36" height="3" rx="1.5" fill="#ffffff" opacity=".7"/></svg>'
    open(R + '/favicon.svg', 'w').write(fav)

if __name__ == '__main__':
    home(); cases(); cv(); playground(); extras(); misc()
    print('built')
