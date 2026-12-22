export LC_ALL=C.UTF-8
probar() {   # la letra y cuántas veces
    nombre=$(printf "$1%.0s" $(seq "$2"))
    if touch "$nombre" 2> error.txt; then resultado=bien; else resultado=$(sed 's/.*: //' error.txt); fi
    echo "$2 veces $1, $(printf %s "$nombre" | wc -c) bytes: $resultado"
}
probar a 255
probar a 256
probar ñ 127
probar ñ 128
