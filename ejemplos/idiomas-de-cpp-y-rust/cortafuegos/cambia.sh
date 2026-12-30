#!/bin/bash
# Un juego de ocho niveles que usan la misma clase. Se compila entero, se
# cambia una línea de la clase y se cuenta lo que vuelve a compilar `make`.
set -euo pipefail
prepara() { # versión
    rm -rf "$1.d" && mkdir "$1.d" && cd "$1.d"
    cp ../vector2.hpp . && cp "../$1.hpp" emisor.hpp && cp "../$1.cpp" emisor.cpp
    for n in $(seq 8); do
        printf '#include "emisor.hpp"\nint nivel_%s() {\n    Emisor e{{%s, 0}, 60};\n    e.avanza(1);\n    return e.vivas();\n}\n' \
            "$n" "$n" > "nivel_$n.cpp"
    done
    {
        for n in $(seq 8); do echo "int nivel_$n();"; done
        echo 'int main() {'
        for n in $(seq 8); do echo "    if (nivel_$n() != 60) return 1;"; done
        echo '}'
    } > juego.cpp
    cat > Makefile <<'M'
O := $(patsubst %.cpp,%.o,$(wildcard *.cpp))
juego: $(O)
	g++ $(O) -o juego
%.o: %.cpp
	@echo compila $<
	@g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror -MMD -c $< -o $@
-include $(O:.o=.d)
M
    make -s -j2 > /dev/null && ./juego
}
cuantos() { make -s -j2 | grep -c '^compila' || true; }
lineas() { g++ -std=c++23 -E -P nivel_1.cpp | wc -l; }
fila() { # rótulo, versión, archivo con lo privado
    prepara "$2"
    l=$(lineas)
    sleep 0.1 && sed -i 's/^    float debe = 0;/&\n    float viento = 0;/' "$3"
    a=$(cuantos)
    sleep 0.1 && sed -i 's/^    int vivas() const;/&\n    void sopla(float);/' emisor.hpp
    b=$(cuantos)
    ./juego && cd ..
    printf '%-22s%12d%14d%16d\n' "$1" "$l" "$a" "$b"
}
echo '                       líneas por   al añadir     al añadir'
echo '                            nivel  un privado   una función'
fila 'todo a la vista' a-la-vista emisor.hpp
fila 'con un unique_ptr' escondido emisor.cpp
fila 'con un puntero crudo' crudo emisor.cpp
echo 'son 10 archivos .cpp: ocho niveles, el juego y la clase'
