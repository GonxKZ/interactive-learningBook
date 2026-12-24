#include "pruebas.cu"
#include <cstdio>

template <class Prueba> void fila(const char *nombre) {
    std::printf("%-12s%11llu%11llu%11llu%11llu\n", nombre, raras<Prueba, Nada>(), raras<Prueba, DeBloque>(),
                raras<Prueba, DeGpu>(), raras<Prueba, DeGpuSc>());
}

int main() {
    std::printf("veces que sale lo raro, de %d\n\n", N * VUELTAS);
    std::printf("            sin vallas  de bloque     de GPU  de GPU, sc\n");
    fila<Aviso>("aviso");
    fila<Cruce>("cruce");
    fila<Adelanto>("adelanto");
    fila<DosVeces>("dos veces");
}
