#include <cuda/atomic>

using Atomica = cuda::atomic_ref<int, cuda::thread_scope_device>;

/** La carta es para otro hilo del mismo bloque. */
__global__ void para_el_bloque(int *carta, int *aviso) {
    *carta = 42;
    __threadfence_block();
    Atomica(*aviso).store(1, cuda::memory_order_relaxed);
}

/** La carta es para un hilo de cualquier bloque. */
__global__ void para_la_gpu(int *carta, int *aviso) {
    *carta = 42;
    __threadfence();
    Atomica(*aviso).store(1, cuda::memory_order_relaxed);
}

/** Lo mismo, dicho en el propio aviso. */
__global__ void con_release(int *carta, int *aviso) {
    *carta = 42;
    Atomica(*aviso).store(1, cuda::memory_order_release);
}

/** Quien la recoge. */
__global__ void con_acquire(int *carta, int *aviso, int *leida) {
    if (Atomica(*aviso).load(cuda::memory_order_acquire) == 1) *leida = *carta;
}
