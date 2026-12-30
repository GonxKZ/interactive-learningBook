# La tanda más corta de cada cuenta, y lo que queda al restar el bucle vacío.
{
    if (!($1 in menor) || $2 < menor[$1]) menor[$1] = $2
}
END {
    print "            ciclos por cuenta   sin el bucle"
    n = split("nada máscara producto división", orden, " ")
    for (i = 1; i <= n; i++)
        printf "%-10s %18.1f %14.1f\n", orden[i], menor[orden[i]], menor[orden[i]] - menor["nada"]
}
