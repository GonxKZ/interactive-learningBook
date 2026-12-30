"""El perfil del informe, cinco veces. Cuántas muestras caen en cada texto."""
import subprocess

TEXTOS = ["cartas", "noticias", "avisos"]

print("muestras   cartas   noticias     avisos")
for _ in range(5):
    pilas = subprocess.run(
        ["./perfilado"], capture_output=True, text=True, check=True
    ).stdout.split("\n")
    veces = [
        sum(int(pila.split()[-1]) for pila in pilas if f"leer_{texto}" in pila)
        for texto in TEXTOS
    ]
    partes = [f"{cuantas:4} {100 * cuantas / sum(veces):3.0f} %" for cuantas in veces]
    print(f"{sum(veces):8} " + "  ".join(partes))
