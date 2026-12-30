# La tanda más corta de cada tabla, con claves que están y con claves que no.
{
    fila = $1 " " $2 " " $3
    if (!(fila in si)) { orden[++n] = fila; si[fila] = $4; no[fila] = $5 }
    if ($4 < si[fila]) si[fila] = $4
    if ($5 < no[fila]) no[fila] = $5
}
END {
    print "casillas   carga                  si está  si no está"
    for (i = 1; i <= n; i++) {
        split(orden[i], d, " ")
        printf "%4d MiB %6.2f %-15s %8.0f %11.0f\n", d[1], d[2] / 100, d[3], si[orden[i]], no[orden[i]]
    }
}
