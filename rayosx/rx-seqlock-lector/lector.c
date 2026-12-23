#include <stdatomic.h>

extern atomic_uint numero;
extern atomic_long x, y;

struct par { long x, y; };

struct par lee(void) {
    for (;;) {
        unsigned antes = atomic_load_explicit(&numero, memory_order_acquire);
        long a = atomic_load_explicit(&x, memory_order_relaxed);
        long b = atomic_load_explicit(&y, memory_order_relaxed);
        atomic_thread_fence(memory_order_acquire);
        unsigned luego = atomic_load_explicit(&numero, memory_order_relaxed);
        if (antes % 2 == 0 && antes == luego) return (struct par){a, b};
    }
}
