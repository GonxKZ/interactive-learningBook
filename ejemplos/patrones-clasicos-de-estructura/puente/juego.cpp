// El juego. Se compila una vez y luego le cambian la biblioteca.
#include CABECERA

#include <cstdio>

int main() {
    Mapa mapa;
    std::printf("  %zu bytes por mapa, %d casillas de hierba\n", sizeof mapa,
                mapa.hierba());
}
