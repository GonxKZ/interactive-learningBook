#include <stdio.h>
#include <stdlib.h>

typedef struct { const char *nombre; int computo, periodo; } Tarea;

// region: respuesta
/** Tiempo de respuesta en el peor caso de t[i]. Van de más urgente a menos. */
static int respuesta(const Tarea *t, int i) {
    int r = t[i].computo;
    printf("%-9s %d", t[i].nombre, r);
    for (;;) {
        int nueva = t[i].computo;
        for (int j = 0; j < i; j++) {
            int veces = (r + t[j].periodo - 1) / t[j].periodo;   // redondea hacia arriba
            nueva += veces * t[j].computo;
        }
        if (nueva == r) return r;
        r = nueva;
        printf(" -> %d", r);
        if (r > t[i].periodo) return r;
    }
}
// endregion

static void analizar(const Tarea *t, int cuantas) {
    double uso = 0;
    for (int i = 0; i < cuantas; i++) uso += (double)t[i].computo / t[i].periodo;
    printf("uso del procesador: %.4f\n", uso);
    for (int i = 0; i < cuantas; i++) {
        int r = respuesta(t, i);
        printf("   %s %d\n", r <= t[i].periodo ? "cabe en" : "NO cabe en", t[i].periodo);
    }
}

int main(int cuantos, char **argumentos) {
    int cual = cuantos > 1 ? atoi(argumentos[1]) : 1;
    // region: conjuntos
    Tarea aparato[] = {{"motor", 1, 5}, {"sensor", 2, 7}, {"pantalla", 20, 40}, {"radio", 1, 100}};
    Tarea dos[] = {{"A", 2, 5}, {"B", 4, 7}};
    Tarea ejercicio[] = {{"A", 1, 4}, {"B", 2, 6}, {"C", 3, 12}};
    Tarea particulas[] = {{"sensor", 1, 10}, {"simula", 9, 20}, {"dibuja", 14, 40}, {"radio", 5, 500}};
    // endregion
    if (cual == 1) analizar(aparato, 3);      // sin la radio
    if (cual == 2) analizar(aparato, 4);
    if (cual == 3) analizar(dos, 2);
    if (cual == 4) analizar(ejercicio, 3);
    if (cual == 5) analizar(particulas, 4);
}
