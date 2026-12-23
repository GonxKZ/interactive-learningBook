# La tanda más corta de cada caso. Hay que llamarlo con LC_ALL=C.
function letras(s) { gsub(/[\200-\277]/, "", s); return length(s) }
{
    if (!($1 in visto)) { visto[$1] = 1; filas[++n] = $1 }
    if (!($2 in visto)) { visto[$2] = 1; columnas[++m] = $2 }
    if (!(($1, $2) in menor) || $3 + 0 < menor[$1, $2]) menor[$1, $2] = $3 + 0
}
END {
    printf "%*s", 24, ""
    for (j = 1; j <= m; ++j) printf "  %s", columnas[j]
    printf "\n"
    for (i = 1; i <= n; ++i) {
        printf "%s%*s", filas[i], 24 - letras(filas[i]), ""
        for (j = 1; j <= m; ++j) printf "  %*.0f", letras(columnas[j]), menor[filas[i], columnas[j]]
        printf "\n"
    }
}
