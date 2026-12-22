#include <stdatomic.h>

int dato;
volatile int listo_volatile;
atomic_int listo_atomico;

void avisar_volatile(void) {
    dato = 42;
    listo_volatile = 1;
}

void avisar_atomico(void) {
    dato = 42;
    atomic_store_explicit(&listo_atomico, 1, memory_order_release);
}
