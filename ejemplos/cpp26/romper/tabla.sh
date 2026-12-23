# Programas que valían en C++23 y que N5050 no admite. Dice si los compiladores lo saben ya.
columna() { printf '%s' "$1"; printf '%*s' $(($2 - ${#1})) ''; }
prueba() {
    if ! aviso=$($1 -std=$2 $3 -o /dev/null 2>&1); then echo error
    elif [[ $aviso == *warning* ]]; then echo aviso
    else echo nada; fi
}
echo "                                         GCC              Clang"
echo "                                         C++23   C++26    C++23   C++26"
for archivo in arrays enums incompleto temporal nombre gorros reservar atomico; do
    columna "$(sed -n '1s|^// ||p' $archivo.cpp)" 41
    columna "$(prueba g++ c++23 $archivo.cpp)" 8; columna "$(prueba g++ c++26 $archivo.cpp)" 9
    columna "$(prueba clang++ c++23 $archivo.cpp)" 8; prueba clang++ c++26 $archivo.cpp
done
