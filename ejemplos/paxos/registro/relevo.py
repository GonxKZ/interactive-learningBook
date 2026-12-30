"""El líder se muere con órdenes a medias, y otro ocupa su sitio."""

from aceptador import Aceptador

NADA = "no hacer nada"
grupo = {letra: Aceptador() for letra in "ABCDE"}

# region: antes
# Lo que mandó el líder 1, y a quién le llegó.
grupo_entero = "ABCDE"
llegaron = {donde: grupo_entero for donde in range(1, 135)}
llegaron |= {135: "CD", 136: "", 137: "", 138: "ABCDE", 139: "ABC",
             140: "E"}
for donde, quienes in llegaron.items():
    for letra in quienes:
        grupo[letra].acepta(1, donde, f"orden {donde}")
# endregion

# El líder nuevo se ha enterado de casi todas.
sabe = {*range(1, 135), 138, 139}
desde = min({*range(1, 200)} - sabe)

# region: relevo
respuestas = [grupo[letra].prepara(2, desde) for letra in "BDE"]

hay = {}                            # posición → la de número más alto
for aceptadas in respuestas:
    for donde, aceptada in aceptadas.items():
        hay[donde] = max(aceptada, hay.get(donde, aceptada))

for donde in range(desde, max(hay) + 1):
    if donde in sabe:
        print(donde, "ya la sabía")
        continue
    orden = hay[donde][1] if donde in hay else NADA
    votos = [letra for letra in "ABCDE"
             if grupo[letra].acepta(2, donde, orden)]
    print(donde, f"propone «{orden}», la aceptan {''.join(votos)}")
print("la próxima que pida un cliente será la", max(hay) + 1)
# endregion
