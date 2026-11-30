"""
GUARDAR VIDEOS: corre en el repo público (minutos gratis) y pasa los videos buenos al repo privado.
  - artifacts "listo-..."   → los que salieron bien van a Releases → "bandeja" del privado (nombre: cuenta--video.mp4)
  - artifacts "leccion-..." → van al release del curso en el privado (ej. curso-video-factory)
No gasta minutos del privado: subir archivos a un release no es una corrida de Actions.
Necesita el secreto BANDEJA_TOKEN (token con permiso Contents: Read and write SOLO en el repo privado).
Si un video ya está en el release, no se vuelve a subir. Los errores quedan en resumen-<artifact>.json en la bandeja.
"""
import json, os, subprocess, zipfile, pathlib, sys

PUB = os.environ["GITHUB_REPOSITORY"]
PRIV = os.environ.get("PRIVADO", "bustabolsas-crypto/proyectos-video-v2")
TOK_PUB = os.environ["GH_TOKEN"]
TOK_PRIV = os.environ.get("BANDEJA_TOKEN", "")
CURSO_DE_LECCION = os.environ.get("CURSO_DE_LECCION", "curso-video-factory")
if not TOK_PRIV:
    print("::error::Falta el secreto BANDEJA_TOKEN en Settings → Secrets → Actions")
    sys.exit(1)


def gh(args, token, out=None):
    env = {**os.environ, "GH_TOKEN": token}
    if out:
        with open(out, "wb") as f:
            subprocess.run(["gh", *args], env=env, check=True, stdout=f)
        return ""
    return subprocess.run(["gh", *args], env=env, check=True, capture_output=True, text=True).stdout


def nombres(tag):
    try:
        data = json.loads(gh(["release", "view", tag, "-R", PRIV, "--json", "assets"], TOK_PRIV))
        return {a["name"] for a in data["assets"]}
    except subprocess.CalledProcessError:
        return None


def subir(tag, archivo, ya):
    nombre = pathlib.Path(archivo).name
    if nombre in ya:
        print(f"  = ya estaba: {nombre}")
        return False
    gh(["release", "upload", tag, str(archivo), "--clobber", "-R", PRIV], TOK_PRIV)
    ya.add(nombre)
    print(f"  ✓ {tag}: {nombre}")
    return True


bandeja = nombres("bandeja")
if bandeja is None:
    gh(["release", "create", "bandeja", "-R", PRIV, "--prerelease", "--title", "Bandeja: videos listos para publicar",
        "--notes", "Videos que salieron bien en el repo de entrenamiento. El nombre empieza con la cuenta. Bájalos, publícalos y bórralos de aquí."], TOK_PRIV)
    bandeja = set()
curso = nombres(CURSO_DE_LECCION) or set()

lista = json.loads(gh(["api", f"repos/{PUB}/actions/artifacts?per_page=100"], TOK_PUB))["artifacts"]
lista = [a for a in lista if not a["expired"] and (a["name"].startswith("listo-") or a["name"].startswith("leccion-"))]
print(f"📦 {len(lista)} artifact(s) por revisar")
total = 0
base = pathlib.Path("tmp-artifacts")
for a in lista:
    d = base / str(a["id"])
    d.mkdir(parents=True, exist_ok=True)
    z = d / "a.zip"
    try:
        gh(["api", f"repos/{PUB}/actions/artifacts/{a['id']}/zip"], TOK_PUB, out=z)
        with zipfile.ZipFile(z) as zf:
            zf.extractall(d)
    except Exception as e:
        print(f"⚠ {a['name']}: no lo pude bajar ({e})")
        continue
    print(f"\n{a['name']}")
    if a["name"].startswith("leccion-"):
        mp4s = sorted(d.rglob("*.mp4"))
        if not mp4s:
            print("  ⚠ no trae video")
        for m in mp4s:
            destino = d / f"{a['name']}.mp4" if len(mp4s) == 1 else m
            if destino != m:
                m.rename(destino)
            total += subir(CURSO_DE_LECCION, destino, curso)
        continue
    try:
        resumen = json.loads((d / "output" / "resumen-render.json").read_text())
    except Exception:
        resumen = []
    carpetas = {"listo": "completados", "en-espera": "en-espera", "fallido": "fallidos"}
    for r in resumen:
        try:
            g = json.loads((d / "guiones" / carpetas.get(r.get("estado"), "x") / r["guion"]).read_text())
        except Exception:
            g = {}
        cuenta = str(g.get("cuenta") or "sin-cuenta").removeprefix("prueba_")
        if r.get("estado") != "listo":
            print(f"  ✗ {cuenta}: {r.get('guion')} ({r.get('estado')})")
            continue
        mp4 = d / r.get("salida", "")
        if not mp4.is_file():
            print(f"  ⚠ {r.get('guion')}: el video no venía en el artifact")
            continue
        destino = d / f"{cuenta}--{mp4.name}"
        mp4.rename(destino)
        total += subir("bandeja", destino, bandeja)
    if resumen:
        rj = d / f"resumen-{a['name']}.json"
        rj.write_text(json.dumps(resumen, ensure_ascii=False, indent=1))
        subir("bandeja", rj, bandeja)

print(f"\n✓ {total} video(s) nuevos guardados en el privado (Releases → bandeja / {CURSO_DE_LECCION})")
