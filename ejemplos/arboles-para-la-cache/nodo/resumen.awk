# La medida más corta de cada caso.
{
    caso = $1 " " $2
    if (!($3 in visto)) { visto[$3] = 1; nombres[++m] = $3 }
    if (!((caso, $3) in menor) || $4 < menor[caso, $3]) menor[caso, $3] = $4
}
END {
    n = split("buscar 100000,buscar 1000000,buscar 4000000,insertar 1000000", casos, ",")
    printf "%-10s", ""
    for (i = 1; i <= n; ++i) { split(casos[i], c, " "); printf "%10s", c[1] }
    printf "\n%-10s", "claves"
    for (i = 1; i <= n; ++i) { split(casos[i], c, " "); printf "%10d", c[2] }
    printf "\n"
    for (j = 1; j <= m; ++j) {
        printf "%-10s", nombres[j]
        for (i = 1; i <= n; ++i)
            if ((casos[i], nombres[j]) in menor) printf "%10.0f", menor[casos[i], nombres[j]]
            else printf "%10s", "-"
        printf "\n"
    }
}
