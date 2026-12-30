# La repetición más corta de cada tamaño.
BEGIN { print "     KiB   ciclos por salto" }
{
    menor = $2
    for (i = 3; i <= NF; i++) if ($i < menor) menor = $i
    printf "%8d %18.1f\n", $1, menor
}
