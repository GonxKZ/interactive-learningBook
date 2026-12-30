#include <stdatomic.h>

void echa(atomic_int *cerrado) {
    while (atomic_exchange_explicit(cerrado, 1, memory_order_acquire)) {}
}

void suelta(atomic_int *cerrado) {
    atomic_store_explicit(cerrado, 0, memory_order_release);
}
