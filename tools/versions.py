"""Escribe site/versions.json: la huella de cada archivo de js/, lib/ y data/. Ejecutar SIEMPRE antes de subir a GitHub.
python3 tools/versions.py          la actualiza y dice qué ha cambiado
python3 tools/versions.py --check  solo comprueba (sale con 1 si está atrasada)"""
import hashlib, json, pathlib, sys
S = pathlib.Path(__file__).resolve().parent.parent / 'site'; out = S / 'versions.json'
new = {f.relative_to(S).as_posix(): hashlib.sha256(f.read_bytes()).hexdigest()[:10]
       for d in ('js', 'lib', 'data') for f in sorted((S / d).rglob('*')) if f.suffix in ('.js', '.json', '.webp', '.png')}
old = json.loads(out.read_text()) if out.exists() else {}
diff = sorted(k for k in {*new, *old} if new.get(k) != old.get(k))
print(len(new), 'archivos;', 'cambian: ' + ', '.join(diff[:20]) + (' …' if len(diff) > 20 else '') if diff else 'al día')
if '--check' in sys.argv: sys.exit(bool(diff))
out.write_text(json.dumps(new, indent=0) + '\n')
