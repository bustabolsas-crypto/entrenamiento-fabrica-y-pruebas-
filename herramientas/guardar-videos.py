"""
GUARDAR VIDEOS: corre en el repo público y pasa TODOS los videos al repo privado. Después los borra del público.
  - artifacts "listo-..."   → los que salieron bien van a Releases → "bandeja" del privado (nombre: cuenta--video.mp4)
  - artifacts "leccion-..." → al release del curso en el privado (ej. curso-video-factory)
  - cualquier otro artifact con videos (pruebas de estilos) → Releases → "pruebas-estilos" del privado
Solo se borra un artifact del público cuando TODOS sus videos están en el privado con el mismo tamaño,
revisado DOS veces (la segunda, un minuto después). Si algo no cuadra, no se borra nada de ese artifact.
Necesita el secreto BANDEJA_TOKEN (token con permiso Contents: Read and write SOLO en el repo privado).
"""
import json, os, subprocess, zipfile, pathlib, sys, time

PUB = os.environ["GITHUB_REPOSITORY"]
PRIV = os.environ.get("PRIVADO", "bustabolsas-crypto/proyectos-video-v2")
TOK_PUB = os.environ["GH_TOKEN"]
TOK_PRIV = os.environ.get("BANDEJA_TOKEN", "")
CURSO_DE_LECCION = os.environ.get("CURSO_DE_LECCION", "curso-video-factory")
BORRAR = os.environ.get("BORRAR_DEL_PUBLICO", "1") == "1"
if not TOK_PRIV:
    print("::error::Falta el secreto BANDEJA_TOKEN en Settings → Secrets → Actions")
    sys.exit(1)

RELEASES = {
    "bandeja": ("Bandeja: videos listos para publicar",
                "Videos que salieron bien en el repo de entrenamiento. El nombre empieza con la cuenta. Bájalos y publícalos."),
    "pruebas-estilos": ("Pruebas de estilos",
                        "Videos de prueba de cada estilo, hechos en el repo de entrenamiento con cuentas de prueba."),
}


def gh(args, token, out=None):
    env = {**os.environ, "GH_TOKEN": token}
    if out:
        with open(out, "wb") as f:
            subprocess.run(["gh", *args], env=env, check=True, stdout=f)
        return ""
    return subprocess.run(["gh", *args], env=env, check=True, capture_output=True, text=True).stdout


def assets(tag):
    """nombre → tamaño de lo que ya hay en el release del privado (None si el release no existe)."""
    try:
        data = json.loads(gh(["release", "view", tag, "-R", PRIV, "--json", "assets"], TOK_PRIV))
        return {a["name"]: a["size"] for a in data["assets"]}
    except subprocess.CalledProcessError:
        return None


def asegurar(tag):
    if assets(tag) is None:
        titulo, notas = RELEASES.get(tag, (tag, ""))
        gh(["release", "create", tag, "-R", PRIV, "--prerelease", "--title", titulo, "--notes", notas], TOK_PRIV)


def subir(tag, archivo):
    archivo = pathlib.Path(archivo)
    ya = assets(tag) or {}
    if ya.get(archivo.name) == archivo.stat().st_size:
        print(f"  = ya estaba: {tag}/{archivo.name}")
        return False
    gh(["release", "upload", tag, str(archivo), "--clobber", "-R", PRIV], TOK_PRIV)
    print(f"  ✓ {tag}: {archivo.name}")
    return True


def todo_en_privado(pendientes):
    """pendientes = [(tag, nombre, tamaño)] → True si todos están en el privado con el mismo tamaño."""
    cache = {}
    for tag, nombre, tam in pendientes:
        if tag not in cache:
            cache[tag] = assets(tag) or {}
        if cache[tag].get(nombre) != tam:
            print(f"  ✗ falta o no cuadra en el privado: {tag}/{nombre}")
            return False
    return True


for tag in ("bandeja", "pruebas-estilos"):
    asegurar(tag)

lista = [a for a in json.loads(gh(["api", f"repos/{PUB}/actions/artifacts?per_page=100"], TOK_PUB))["artifacts"]
         if not a["expired"]]
print(f"📦 {len(lista)} artifact(s) en el público")
base = pathlib.Path("tmp-artifacts")
total = borrados = 0
por_revisar = []  # (artifact, [(tag, nombre, tamaño)])
usados_nuevos = set()   # guiones de la cola del privado que ya se hicieron (salieran bien o no)
aprendido_nuevo = []    # los que fallaron, para que Claude los arregle
for a in lista:
    nombre_a = a["name"]
    d = base / str(a["id"])
    d.mkdir(parents=True, exist_ok=True)
    try:
        gh(["api", f"repos/{PUB}/actions/artifacts/{a['id']}/zip"], TOK_PUB, out=d / "a.zip")
        with zipfile.ZipFile(d / "a.zip") as zf:
            zf.extractall(d)
    except Exception as e:
        print(f"⚠ {nombre_a}: no lo pude bajar ({e})")
        continue
    print(f"\n{nombre_a}")
    pendientes = []

    if nombre_a.startswith("listo-"):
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
            if g.get("_colaPrivada"):
                usados_nuevos.add(g["_colaPrivada"])
            if r.get("estado") != "listo":
                print(f"  ✗ no salió: {cuenta}: {r.get('guion')} ({r.get('estado')})")
                aprendido_nuevo.append({"fecha": time.strftime("%Y-%m-%d"), "cuenta": cuenta, "guion": r.get("guion"),
                                        "cola": g.get("_colaPrivada"), "estado": r.get("estado"),
                                        "error": r.get("error"), "faltantes": r.get("faltantes")})
                continue
            mp4 = d / r.get("salida", "")
            if not mp4.is_file():
                print(f"  ⚠ {r.get('guion')}: el video no venía en el artifact")
                continue
            destino = d / f"{cuenta}--{mp4.name}"
            mp4.rename(destino)
            total += subir("bandeja", destino)
            pendientes.append(("bandeja", destino.name, destino.stat().st_size))
        if resumen:
            rj = d / f"resumen-{nombre_a}.json"
            rj.write_text(json.dumps(resumen, ensure_ascii=False, indent=1))
            subir("bandeja", rj)
            pendientes.append(("bandeja", rj.name, rj.stat().st_size))
    else:
        mp4s = sorted(d.rglob("*.mp4"))
        tag = CURSO_DE_LECCION if nombre_a.startswith("leccion-") else "pruebas-estilos"
        for m in mp4s:
            if nombre_a.startswith("leccion-") and len(mp4s) == 1:
                destino = d / f"{nombre_a}.mp4"
            else:
                destino = d / f"{nombre_a}--{m.name}"
            m.rename(destino)
            total += subir(tag, destino)
            pendientes.append((tag, destino.name, destino.stat().st_size))
        if not mp4s:
            print("  (sin video: solo hojas de revisión; se queda en el público)")
            continue
    if pendientes:
        por_revisar.append((a, pendientes))

def anotar_en_privado():
    """Marca los guiones hechos en usados/github.json y los errores en aprendido/entrenamiento.json (rama "guiones" del privado),
    para que la próxima copia al público no los mande otra vez."""
    if not usados_nuevos and not aprendido_nuevo:
        return True
    url = os.environ.get("PRIV_GIT_URL") or f"https://x-access-token:{TOK_PRIV}@github.com/{PRIV}.git"
    run = lambda *a, cwd=None: subprocess.run(list(a), cwd=cwd, check=True, capture_output=True, text=True)
    carpeta = pathlib.Path("privado-guiones")
    for intento in (1, 2):
        try:
            if carpeta.exists():
                subprocess.run(["rm", "-rf", str(carpeta)], check=True)
            run("git", "clone", "-q", "--depth", "1", "--branch", "guiones", url, str(carpeta))
            def leer(ruta, defecto):
                try:
                    return json.loads((carpeta / ruta).read_text())
                except Exception:
                    return defecto
            usados = leer("usados/github.json", [])
            usados += [u for u in sorted(usados_nuevos) if u not in usados]
            aprendido = (leer("aprendido/entrenamiento.json", []) + aprendido_nuevo)[-300:]
            for ruta, datos in (("usados/github.json", usados), ("aprendido/entrenamiento.json", aprendido)):
                (carpeta / ruta).parent.mkdir(parents=True, exist_ok=True)
                (carpeta / ruta).write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n")
            run("git", "add", "-A", cwd=carpeta)
            if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=carpeta).returncode == 0:
                return True
            run("git", "-c", "user.name=guardar-videos", "-c", "user.email=noreply@github.com", "commit", "-q", "-m",
                f"entrenamiento: {len(usados_nuevos)} guion(es) hechos, {len(aprendido_nuevo)} con error", cwd=carpeta)
            run("git", "push", "-q", "origin", "HEAD:guiones", cwd=carpeta)
            print(f"\n📝 Anotado en el privado: {len(usados_nuevos)} guion(es) hechos, {len(aprendido_nuevo)} con error")
            return True
        except subprocess.CalledProcessError:
            print(f"⚠ No pude anotar en la rama guiones (intento {intento})")
    print("::warning::No se anotaron los guiones hechos; los videos de la cola se quedan en el público para la siguiente vuelta")
    return False


anotado = anotar_en_privado()
if not anotado:
    por_revisar = [(a, p) for a, p in por_revisar if not a["name"].startswith("listo-")]

# Doble revisión antes de borrar
if BORRAR and por_revisar:
    print("\n🔎 Revisión 1 de 2…")
    ok1 = [(a, p) for a, p in por_revisar if todo_en_privado(p)]
    time.sleep(60)
    print("🔎 Revisión 2 de 2…")
    for a, p in ok1:
        if todo_en_privado(p):
            gh(["api", "-X", "DELETE", f"repos/{PUB}/actions/artifacts/{a['id']}"], TOK_PUB)
            borrados += 1
            print(f"  🗑 borrado del público: {a['name']} ({len(p)} archivo(s) confirmados en el privado)")

print(f"\n✓ {total} archivo(s) nuevos en el privado · {borrados} artifact(s) borrados del público después de revisar 2 veces")
print(f"  Bandeja:          https://github.com/{PRIV}/releases/tag/bandeja")
print(f"  Pruebas de estilos: https://github.com/{PRIV}/releases/tag/pruebas-estilos")
print(f"  Curso:            https://github.com/{PRIV}/releases/tag/{CURSO_DE_LECCION}")
