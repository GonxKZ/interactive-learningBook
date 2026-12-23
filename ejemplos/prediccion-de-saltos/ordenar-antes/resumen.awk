# De cada caso, la repetición más corta: es la que menos ha sufrido a los demás programas.
{
    menor[$1] = $2
    for (i = 3; i <= NF; i++) if ($i < menor[$1]) menor[$1] = $i
    printf "%-23s %5.2f ciclos por número\n", $1, menor[$1]
}
END {
    printf "con salto, el desorden multiplica el tiempo por %.1f\n", menor["desordenados-con-salto"] / menor["ordenados-con-salto"]
    printf "sin salto, lo multiplica por %.1f\n", menor["desordenados-sin-salto"] / menor["ordenados-sin-salto"]
}
