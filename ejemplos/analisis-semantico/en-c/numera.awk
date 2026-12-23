# Cambia cada dirección por un número corto, siempre el mismo.
{
    while (match($0, /0x[0-9a-f]+/)) {
        nodo = substr($0, RSTART, RLENGTH)
        if (!(nodo in numero)) numero[nodo] = ++cuantos
        $0 = substr($0, 1, RSTART - 1) "#" numero[nodo] \
             substr($0, RSTART + RLENGTH)
    }
    print
}
