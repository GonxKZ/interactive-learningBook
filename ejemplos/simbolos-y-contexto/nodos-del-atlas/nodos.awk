# De cada espacio de nombres se queda con las clases de nodo que hay dentro, sin repetir y en el orden en que salen.
function escribe() { if (nombre) print nombre ":" lista }
/^[|`]-/ {
    escribe()
    nombre = ""
    if ($1 ~ /NamespaceDecl$/ && $NF ~ /^[a-z]+_[a-z_]+$/) { nombre = $NF; lista = ""; split("", vistos) }
    next
}
nombre {
    nodo = $0
    sub(/^[|` -]+/, "", nodo)
    sub(/ .*/, "", nodo)
    # Fuera lo que no es un nodo: los datos de una clase, sus bases y los huecos.
    if (nodo !~ /^[A-Z][A-Za-z]+(Decl|Stmt|Expr|Operator|Literal|Attr|Specifier|Requirement|Initializer)$/) next
    if (!(nodo in vistos)) { vistos[nodo] = 1; lista = lista " " nodo }
}
END { escribe() }
