# La mediana de los valores que hay desde el campo «desde» hasta el final de la línea.
function mediana(desde,    i, j, n, v, x) {
    n = 0
    for (i = desde; i <= NF; i++) {
        x = $i
        for (j = ++n; j > 1 && v[j - 1] > x; j--) v[j] = v[j - 1]
        v[j] = x
    }
    return v[int((n + 1) / 2)]
}
{ m[$1, $2] = mediana(3); if ($2 > ultimo) ultimo = $2 }
END {
    print "vecinos  cada 4096  cada 4160   (ns por paso)"
    for (k = 1; k <= ultimo; k++) printf "%7d %10.2f %10.2f\n", k, m[4096, k], m[4160, k]
}
