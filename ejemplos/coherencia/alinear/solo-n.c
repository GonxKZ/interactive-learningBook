// Las variables de saltos-primera.c con alignas(64) delante de n. No mide nada: está para ver dónde caen.
#include <stdatomic.h>
#include <stdint.h>

#define NUMEROS 20000

alignas(64) static _Atomic uint64_t contador;

static void escribe(void) {
    alignas(64) static uint64_t n;
    for (int i = 0; i < NUMEROS; i++) {
        n = n + 1;
        atomic_store_explicit(&contador, n, memory_order_relaxed);
    }
}

static uint64_t visto[NUMEROS];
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

int main(void) {
    escribe();
    mira();
    return visto[0] == 0;
}
