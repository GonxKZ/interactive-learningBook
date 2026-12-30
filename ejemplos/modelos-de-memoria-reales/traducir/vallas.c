#include <stdatomic.h>

void acquire(void) { atomic_thread_fence(memory_order_acquire); }
void release(void) { atomic_thread_fence(memory_order_release); }
void acq_rel(void) { atomic_thread_fence(memory_order_acq_rel); }
void seq_cst(void) { atomic_thread_fence(memory_order_seq_cst); }
