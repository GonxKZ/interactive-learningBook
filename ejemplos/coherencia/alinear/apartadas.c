// Lo que escribe cada hilo, en su propia línea. No mide nada: está para ver dónde cae cada cosa.
#include <stdatomic.h>
#include <stdint.h>

#define NUMEROS 20000

// region: variables
alignas(64) static _Atomic uint64_t contador;
alignas(64) static uint64_t n;    // del hilo que escribe
static struct {                   // del hilo que mira
    alignas(64) uint64_t ultimo;
    int vistos, retrocesos;
} mirador;
// endregion

static void escribe(void) {
    for (int i = 0; i < NUMEROS; i++) {
        n = n + 1;
        atomic_store_explicit(&contador, n, memory_order_relaxed);
    }
}

static uint64_t visto[NUMEROS];

static void mira(void) {
    mirador.vistos = mirador.retrocesos = 0;
    do {
        uint64_t ahora = atomic_load_explicit(&contador, memory_order_relaxed);
        if (ahora == mirador.ultimo) continue;
        if (ahora < mirador.ultimo) mirador.retrocesos++;
        visto[mirador.vistos++] = mirador.ultimo = ahora;
    } while (mirador.vistos == 0 || mirador.ultimo % NUMEROS != 0);
}

int main(void) {
    escribe();
    mira();
    return visto[0] == 0;
}
