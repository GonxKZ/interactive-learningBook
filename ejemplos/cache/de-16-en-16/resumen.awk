# La repetición más corta de cada separación y cuántos enteros se tocan.
BEGIN { print "separación  enteros tocados      ms" }
{
    menor = $2
    for (i = 3; i <= NF; i++) if ($i < menor) menor = $i
    printf "%10d %16d %7.1f\n", $1, 64 * 1024 * 1024 / $1, menor
}
