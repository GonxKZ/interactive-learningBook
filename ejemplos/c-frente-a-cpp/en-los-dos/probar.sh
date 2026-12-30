# Los programas de la lámina, compilados como C y como C++ sin añadidos de GCC: lo que escriben o por qué no se puede.
#   bash probar.sh cuatro-bytes
como_c='gcc -pedantic-errors -std=c23'
como_cpp='g++ -pedantic-errors -std=c++23'

# Lo que contesta el compilador o el enlazador, sin el nombre del archivo ni el renglón.
pegas() {
    grep -oE "error: .*|undefined reference to .*|multiple definition of [^;]*" dice.txt |
        sed 's/^error: //; /ld returned/d' | awk '!visto[$0]++ { print "    no: " $0 }'
}

# prueba <con qué se compila, tal como se va a leer> <orden de compilar…>
prueba() {
    echo "$1"
    shift
    if "$@" -o p 2> dice.txt; then
        { stdbuf -oL ./p > sale.txt; } 2> /dev/null && murio=no || murio=sí
        sed 's/^/    /' sale.txt
        [ -s sale.txt ] || [ $murio = sí ] || echo '    (compila)'
        [ $murio = no ] || echo '    (se cae)'
    else
        pegas
    fi
}
en_c() { local con=$1; shift; prueba "C$con" $como_c "$@"; }
en_cpp() { local con=$1; shift; prueba "C++$con" $como_cpp -x c++ "$@"; }
en_los_dos() { echo "== $1"; en_c '' "$1"; en_cpp '' "$1"; }
con_y_sin_optimizar() {
    echo "== $1"
    for con in -O0 -O2; do en_c " $con" $con "$1"; done
    for con in -O0 -O2; do en_cpp " $con" $con "$1"; done
}
# Los nombres que hay en un archivo objeto: T, R o W si se ven desde fuera; r si no; U si lo está buscando.
nombres() { nm "$1.o" | grep -E "$2" | sed -E "s/^ *[0-9a-f]* */    $1.o  /"; }

case $1 in
cuatro-bytes) en_los_dos vecinos.c; en_los_dos vecinos-molde.c ;;
un-seis) en_los_dos cinco.c; en_los_dos azul.c; en_los_dos byte.c ;;
escrito-al-reves)
    en_los_dos orden.c
    en_los_dos ordenado.c
    echo '== miembros.cpp'
    en_cpp '' miembros.cpp ;;
la-promesa) con_y_sin_optimizar poner.c; con_y_sin_optimizar poner-guiones.c ;;
tres-millones)
    for cuantos in 3 2000000 3000000; do
        echo "== fila.c con $cuantos"
        en_c '' -DCUANTOS=$cuantos fila.c
        en_cpp '' -DCUANTOS=$cuantos fila.c
    done
    echo '== vector.cpp con 3000000'
    en_cpp '' -DCUANTOS=3000000 vector.cpp ;;
dos-listas) for f in punto mesa alias nodo; do en_los_dos $f.c; done ;;
dos-funciones)
    en_los_dos efes.c
    $como_cpp -x c++ -c efes.c -o efes.o && nombres efes ' T _Z1f'
    for f in larga elige elige-larga; do en_los_dos $f.c; done ;;
una-constante) for f in tamano tamano23 exacto exacto-f; do en_los_dos $f.c; done ;;
area)
    for llamada in 'area(3.0, 4.0)' 'area(3, 4)'; do
        echo "== area.c con $llamada"
        prueba 'C17' gcc -pedantic-errors -std=c17 "-DLLAMADA=$llamada" area.c
        en_c '' "-DLLAMADA=$llamada" area.c
        en_cpp '' "-DLLAMADA=$llamada" area.c
    done
    echo '== area-tipos.c con area(3, 4)'
    en_c '' '-DLLAMADA=area(3, 4)' area-tipos.c
    en_cpp '' '-DLLAMADA=area(3, 4)' area-tipos.c ;;
una-cabecera)
    for h in marcador marcador-extern marcador-para-dos; do
        echo "== $h.h"
        echo 'La biblioteca, en C'
        $como_c "-DCABECERA=\"$h.h\"" -c marcador.c 2> dice.txt && nombres marcador sumar || pegas
        # Con la que C no entiende, la biblioteca se queda como estaba.
        $como_cpp "-DCABECERA=\"$h.h\"" -c juego.cpp
        echo 'El juego, en C++'
        nombres juego sumar
        prueba 'Los dos juntos' g++ marcador.o juego.o
    done ;;
cuanto-ocupa) en_los_dos bytes.c ;;
menos-dos-y-medio) en_los_dos absoluto.c ;;
dos-archivos)
    # mezcla <la cabecera del juego> <la de la sala>
    mezcla() {
        echo "== juego.c con $1 y sala.c con $2"
        for como in C C++; do
            if [ $como = C ]; then con=$como_c; else con="$como_cpp -x c++"; fi
            $con "-DCABECERA=\"$1\"" -c juego.c
            $con "-DCABECERA=\"$2\"" -c sala.c
            prueba $como g++ juego.o sala.o
            nombres juego LIMITE
            nombres sala LIMITE
        done
    }
    mezcla limite.h limite.h
    mezcla limite-fuera.h limite.h
    mezcla limite-constexpr.h limite-constexpr.h ;;
sin-return) con_y_sin_optimizar saludar.c; con_y_sin_optimizar saludar-bien.c ;;
inline)
    # juntos <cabecera> <archivos…>
    juntos() {
        local h=$1; shift
        echo "== $h con $*"
        for con in -O0 -O2; do
            en_c " $con" $con "-DCABECERA=\"$h\"" "$@"
            en_cpp " $con" $con "-DCABECERA=\"$h\"" "$@"
        done
    }
    juntos doble.h uno.c dos.c
    juntos doble.h uno.c dos.c cuerpo.c
    juntos doble-static.h uno.c dos.c ;;
esac
