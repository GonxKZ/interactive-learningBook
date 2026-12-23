#include <stdatomic.h>

#define relaxed memory_order_relaxed
#define consume memory_order_consume
#define acquire memory_order_acquire
#define release memory_order_release
#define seq_cst memory_order_seq_cst

extern atomic_int a;

void guarda_relaxed(int v) { atomic_store_explicit(&a, v, relaxed); }
void guarda_release(int v) { atomic_store_explicit(&a, v, release); }
void guarda_seq_cst(int v) { atomic_store_explicit(&a, v, seq_cst); }

int lee_relaxed(void) { return atomic_load_explicit(&a, relaxed); }
int lee_consume(void) { return atomic_load_explicit(&a, consume); }
int lee_acquire(void) { return atomic_load_explicit(&a, acquire); }
int lee_seq_cst(void) { return atomic_load_explicit(&a, seq_cst); }

int suma_relaxed(void) { return atomic_fetch_add_explicit(&a, 1, relaxed); }
int suma_seq_cst(void) { return atomic_fetch_add_explicit(&a, 1, seq_cst); }
