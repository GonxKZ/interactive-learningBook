#include <stdatomic.h>

volatile int cuenta_volatile;
atomic_int cuenta_atomica;

void sumar_volatile(void) {
    cuenta_volatile++;
}

void sumar_atomico(void) {
    atomic_fetch_add(&cuenta_atomica, 1);
}
