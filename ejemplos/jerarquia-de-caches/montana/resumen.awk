# De cada casilla, la pasada más rápida.
{ m = $3; for (i = 4; i <= NF; i++) if ($i > m) m = $i; v[$1, $2] = m; if ($1 == 1) tam[++n] = $2 }
END {
    print "     KiB   paso 1   paso 2   paso 4   paso 8  paso 16   (GB por segundo)"
    for (k = 1; k <= n; k++) {
        printf "%8d", tam[k]
        for (p = 1; p <= 16; p *= 2) printf " %8.2f", v[p, tam[k]]
        print ""
    }
}
