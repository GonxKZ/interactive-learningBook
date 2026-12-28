#include "pruebas.cu"
#include <cstdio>

int main() {
    std::printf("el aviso sin vallas, de %d\n", N * VUELTAS);
    std::printf("  cada variable en su línea  %6llu\n", raras<Aviso, Nada, Separadas>());
    std::printf("  las dos en la misma línea  %6llu\n", raras<Aviso, Nada, Juntas>());
}
