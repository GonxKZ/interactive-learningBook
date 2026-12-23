# La tanda más corta de cada tabla, con claves que están y con claves que no.
{
    fila = $1 " " $2 " " $3
    if (!(fila in si)) { si[fila] = $4; no[fila] = $5 }
    if ($4 < si[fila]) si[fila] = $4
    if ($5 < no[fila]) no[fila] = $5
}
END {
    print "casillas     carga                    si está  si no está"
    n = split("nada unordered_map lineal suiza suiza-pidiendo rust rust-con-semilla", tabla, " ")
    for (mib = 1; mib <= 64; mib += 63)
        for (d = 7; d <= 14; d += 7)
            for (i = 1; i <= n; i++) {
                fila = mib " " d " " tabla[i]
                printf "%4d MiB   %.4f %-17s %8.0f %11.0f\n", mib, d / 16, tabla[i], si[fila], no[fila]
            }
}
