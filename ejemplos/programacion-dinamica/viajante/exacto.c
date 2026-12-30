#include <stdio.h>

#include "mapa.h"
#include "conjuntos.h"

// region: probando
// Todas las maneras de seguir desde `aqui`, con `visto` ya visitado.
static int probando(int aqui, uint32_t visto) {
    if (visto == (1u << n) - 1)
        return d[aqui][0];
    int mejor = INFINITO;
    for (int j = 1; j < n; j++)
        if (!(visto >> j & 1)) {
            pasos++;
            int sale = d[aqui][j] + probando(j, visto | 1u << j);
            if (sale < mejor)
                mejor = sale;
        }
    return mejor;
}
// endregion

int main(void) {
    printf("ciudades   probando todos   por conjuntos   el viaje\n");
    for (int cuantas = 6; cuantas <= 20; cuantas += 2) {
        mapa(cuantas, 7);
        char todos[24] = "";
        int a = -1;
        if (cuantas <= 12) {
            pasos = 0;
            a = probando(0, 1);
            snprintf(todos, sizeof todos, "%lld", pasos);
        }
        pasos = 0;
        int b = por_conjuntos();
        printf("%8d %16s %15lld %10d\n", n, todos, pasos, b);
        if (a >= 0 && a != b)
            return 1;
    }
}
