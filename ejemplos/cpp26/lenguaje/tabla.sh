# Compila cada archivo con los dos compiladores y dice cuáles aceptan. Con «todo», enseña además el valor de cada macro.
modo=$1
columna() { printf '%s' "$1"; printf '%*s' $(($2 - ${#1})) ''; }
prueba() {
    if ! aviso=$($1 -std=c++26 "$2" -o /dev/null 2>&1); then echo no
    elif [[ $aviso == *ignored* ]]; then echo 'no hace caso'
    elif [[ $aviso == *extension* ]]; then echo 'sí, avisa'
    else echo sí; fi
}
valor() { echo "$2" | "$1" -std=c++26 -E -P -x c++ - | sed 's/^__.*/no/; s/L$//'; }

if [ "$modo" = todo ]; then echo "novedad                             documento  N5050       GCC           Clang         macro: N5050   GCC     Clang"
else echo "novedad                             GCC 15.2      Clang 21.1"; fi
los_dos=0
for archivo in paquete sin-nombre mensaje motivo condicion colocar amigos embed atributo desde-void repartir plegadas \
    indeterminada excepcion base-virtual ligadura-constexpr union-trivial de-conceptos contrato reflexion expansion; do
    IFS='|' read -r nombre papel sitio macro < <(sed -n '1s|^// ||p' $archivo.cpp)
    gcc=$(prueba g++ $archivo.cpp) clang=$(prueba clang++ $archivo.cpp)
    [[ $gcc == sí* && $clang == sí* ]] && los_dos=$((los_dos + 1))
    columna "$nombre" 36
    if [ "$modo" = todo ]; then
        columna "$papel" 11; columna "$sitio" 12; columna "$gcc" 14; columna "$clang" 14
        if [ -n "$macro" ]; then
            columna "$(awk -v m=$macro '$1 == m { print $2 }' macros-de-n5050.txt)" 15
            columna "$(valor g++ $macro)" 8; valor clang++ $macro
        else echo 'no tiene'; fi
    else columna "$gcc" 14; echo "$clang"; fi
done
[ "$modo" = todo ] || echo "con los dos: $los_dos de 21"
