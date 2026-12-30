# La tanda más corta de cada tabla, con claves al azar y con ocho que se repiten.
{
    fila = $1 " " $2
    if (!(fila in azar)) { azar[fila] = $3; ocho[fila] = $4 }
    if ($3 < azar[fila]) azar[fila] = $3
    if ($4 < ocho[fila]) ocho[fila] = $4
}
END {
    print "claves                       al azar   ocho, repetidas"
    n = split("nada vector map map-en-orden map-con-huecos", tabla, " ")
    for (bits = 10; bits <= 23; bits++)
        for (i = 1; i <= n; i++) {
            fila = 2 ^ bits " " tabla[i]
            if (fila in azar) printf "%8d   %-15s %9.0f %18.0f\n", 2 ^ bits, tabla[i], azar[fila], ocho[fila]
        }
}
