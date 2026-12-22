# De las quince medidas de cada caso, la más corta.
BEGIN { print "respiro  8 vecinos  9 vecinos  10 vecinos  12 vecinos  16 vecinos   (ns por vecino y su respiro)" }
{
    m[$1, $2] = $3
    for (i = 4; i <= NF; i++) if ($i < m[$1, $2]) m[$1, $2] = $i
    if ($1 > ultimo) ultimo = $1
}
END {
    for (r = 0; r <= ultimo; r++)
        printf "%7d %10.2f %10.2f %11.2f %11.2f %11.2f\n", r, m[r, 8], m[r, 9], m[r, 10], m[r, 12], m[r, 16]
}
