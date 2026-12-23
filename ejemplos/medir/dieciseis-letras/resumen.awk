# De cada grupo de tiempos, ya ordenados: el menor, la mediana y la media.
function escribir() {
    printf "%s", grupo
    if (TODO) printf " %d", tiempos[1]
    printf " %d", (tiempos[int((n + 1) / 2)] + tiempos[int(n / 2) + 1]) / 2
    if (TODO) printf " %d", suma / n
    if (RESTO) printf " %d", resto
    print ""
}
NR == 1 { grupo = $POR }
$POR != grupo { escribir(); grupo = $POR; n = suma = 0 }
{ tiempos[++n] = $2; suma += $2; resto = $3 }
END { escribir() }
