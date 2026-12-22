// La primera versión de saltos.c, con un fallo que no cambia lo que hace, solo lo que tarda.
#include "medir.h"

#define NUMEROS 20000

// region: escribe-o-mira
alignas(64) static _Atomic uint64_t contador;

static void escribe(void) {
    static uint64_t n;
    for (int i = 0; i < NUMEROS; i++) {
        n = n + 1;
        atomic_store_explicit(&contador, n, memory_order_relaxed);
    }
}

static uint64_t visto[NUMEROS];  // cada número nuevo que encuentra el que mira
static int vistos, retrocesos;

static void mira(void) {
    static uint64_t ultimo;
    vistos = retrocesos = 0;
    do {
        uint64_t ahora = atomic_load_explicit(&contador, memory_order_relaxed);
        if (ahora == ultimo) continue;
        if (ahora < ultimo) retrocesos++;
        visto[vistos++] = ultimo = ahora;
    } while (vistos == 0 || ultimo % NUMEROS != 0);
}
// endregion

static void cada_uno(int hilo) {
    if (hilo == 0) escribe();
    else mira();
}

int main(void) {
    double tardanza = medir(2, cada_uno);
    printf("ha visto %d de los %d números, ", vistos, NUMEROS);
    puts(vistos * 100 < NUMEROS ? "menos de uno de cada cien" : "al menos uno de cada cien");
    printf("ha ido hacia atrás %d veces\n", retrocesos);
    for (int i = vistos / 2; i < vistos / 2 + 10; i++)
        printf("%d ", (int)((visto[i] - 1) % NUMEROS + 1));
    printf("\n%.2f ns por número\n", tardanza / NUMEROS);
}
