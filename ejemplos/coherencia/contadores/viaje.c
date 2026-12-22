// Cuánto tarda un núcleo en ver lo que acaba de escribir otro.
#include "medir.h"

#define PASES 2000

// region: pase
alignas(64) static atomic_int pelota;

// El hilo 0 escribe los impares y el 1 los pares: cada uno espera el número del otro.
static void pase(int hilo) {
    for (int i = 0; i < PASES; i++) {
        while (atomic_load(&pelota) % 2 != hilo) {}
        atomic_store(&pelota, atomic_load(&pelota) + 1);
    }
}
// endregion

int main(void) {
    printf("%.0f ns entre que uno escribe y el otro contesta\n", medir(2, pase) / (2 * PASES));
}
