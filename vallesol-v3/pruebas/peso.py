#!/usr/bin/env python3
"""Mide qué pesa más en el HTML compilado: python3 pruebas/peso.py salida.html"""
import re, sys, pathlib
t = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); src = pathlib.Path(__file__).resolve().parent.parent / 'src'
print('HTML total: %d KB' % (len(t) // 1024))
for n in ['three.bundle.js', 'portadas.js', 'estilo.css', 'main.js', 'edificios.js', 'gente_modelos.js']:
    print('  %-18s %5d KB' % (n, len((src / n).read_text(encoding='utf-8')) // 1024))
print('  datos base64 (sonidos, humo, imágenes): %d KB' % (sum(len(m) for m in re.findall(r'[A-Za-z0-9+/=]{20000,}', t)) // 1024))
