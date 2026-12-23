# La tanda más corta de cada caso.
{
    if (!($1 in visto)) { visto[$1] = 1; tamanos[++n] = $1 }
    if (!($2 in visto)) { visto[$2] = 1; nombres[++m] = $2 }
    if (!(($1, $2) in menor) || $3 < menor[$1, $2]) menor[$1, $2] = $3
}
END {
    printf "%-21s", "números"
    for (i = 1; i <= n; ++i) printf "%9d", tamanos[i]
    printf "\n"
    for (j = 1; j <= m; ++j) {
        printf "%-20s", nombres[j]
        for (i = 1; i <= n; ++i) printf "%9.0f", menor[tamanos[i], nombres[j]]
        printf "\n"
    }
}
