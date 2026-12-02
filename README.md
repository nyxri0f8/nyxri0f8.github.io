# 墨 Varun S — portfolio

Live at **[nyx.fitti.in](https://nyx.fitti.in)** (hosted on my home server through a Cloudflare Tunnel). Mirror: [nyxri0f8.github.io](https://nyxri0f8.github.io).

A Japanese ink-painting portfolio. Pre-final year B.E. ECE at Rajalakshmi Institute of Technology, Chennai.

- **Intro film:** a three.js flight through mountains, sakura groves, a torii gate and a pagoda town.
- **Hero:** a WebGL sumi-e shader with mountain layers and a red sun. The name is brush-written letter by letter, and a sakura tree grows beside it.
- **Sound:** koto, wind and wind-chimes, generated live with the Web Audio API. Nothing is loaded from a file.
- **Interaction:** the pointer leaves a dry-brush ink trail, and sakura petals drift as 3D objects.
- **Work:** a three.js laptop opens as you scroll and shows each project.

It's plain static files with no build step. Libraries load from a CDN: three.js, GSAP with ScrollTrigger, and Lenis.

```
python -m http.server 5180
```

Paintings used are public domain: Sesshū Tōyō's *Haboku Landscape* and Hasegawa Tōhaku's *Pine Trees*. Credits are in the site footer.
