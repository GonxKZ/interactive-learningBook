#include <stdatomic.h>

extern atomic_int x, y;

int levanta_y_mira(void) {
    atomic_store_explicit(&x, 1, memory_order_seq_cst);
    return atomic_load_explicit(&y, memory_order_acquire);
}
