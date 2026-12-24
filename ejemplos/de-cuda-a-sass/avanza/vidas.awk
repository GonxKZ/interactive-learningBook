# De cada línea de nvdisasm, la instrucción y la columna de los registros normales.
/^ +[/][*]/ {
    orden = $0
    sub(/^ *[^ ]+ +/, "", orden)
    vivos = orden
    sub(/ *[/][/].*/, "", orden)
    sub(/.*[/][/] [|]/, "", vivos)
    sub(/ *[|].*/, "", vivos)
    printf "%-46s%s\n", orden, vivos
    if (orden ~ /^EXIT/) exit
}
