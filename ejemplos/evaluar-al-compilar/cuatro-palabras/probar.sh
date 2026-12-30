prueba() {
    printf '%-36s' "$2"
    for p in const constexpr constinit consteval; do
        if "$COMPILADOR" -std=c++23 "-DPALABRA=$p" -c "$1" 2>/dev/null
        then printf 'sí         '; else printf 'no         '; fi
    done
    echo
}

printf '%-36s%s\n' '' 'const     constexpr constinit consteval'
prueba cambiar.cpp 'vidas = 2;'
prueba leer.cpp    'PALABRA int vidas = leer();'
prueba tamano.cpp  'int corazones[vidas];'
prueba llamar.cpp  'PALABRA int doble(int n)'
