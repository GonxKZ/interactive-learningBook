# La tanda más corta de cada caso, quitando lo que cuesta no buscar nada.
$1 != "#" {
    caso = $1 " " $2
    if (!(caso in visto)) { visto[caso] = 1; casos[++n] = caso }
    if (!($3 in visto)) { visto[$3] = 1; if ($3 != "nada") nombres[++m] = $3 }
    if (!((caso, $3) in menor) || $4 < menor[caso, $3]) menor[caso, $3] = $4
}
END {
    printf "%-20s", "claves"
    for (i = 1; i <= n; ++i) { split(casos[i], c, " "); printf "%10d", c[1] }
    printf "\n%-20s", "páginas"
    for (i = 1; i <= n; ++i) { split(casos[i], c, " "); printf "%10s", c[2] }
    printf "\n"
    for (j = 1; j <= m; ++j) {
        printf "%-20s", nombres[j]
        for (i = 1; i <= n; ++i) printf "%10.0f", menor[casos[i], nombres[j]] - menor[casos[i], "nada"]
        printf "\n"
    }
}
