# De cada caso, la pasada más rápida. Los ciclos salen de la regla de 8 KiB, que son 4.
{ m = $3; for (i = 4; i <= NF; i++) if ($i < m) m = $i; ns[$1, $2] = m; if ($1 == "en-orden") tam[++n] = $2 }
END {
    print "     KiB  en orden   al azar  páginas de 2 MiB   (ns por salto)"
    for (k = 1; k <= n; k++) {
        t = tam[k]
        if (log(t) / log(2) == int(log(t) / log(2) + 1e-9))
            printf "%8d %9.1f %9.1f %17.1f\n", t, ns["en-orden", t], ns["al-azar", t], ns["al-azar-2MiB", t]
    }
}
