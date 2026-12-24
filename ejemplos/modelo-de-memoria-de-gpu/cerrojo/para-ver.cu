#include <cuda/atomic>

namespace cu = cuda;

// region: kernel
__global__ void una_suma(int *cerrojo, int *total) {
    cu::atomic_ref<int, cu::thread_scope_device> llave(*cerrojo);
    int libre = 0;
    while (!llave.compare_exchange_weak(libre, 1, cu::memory_order_acquire, cu::memory_order_relaxed)) libre = 0;
    *total += 1;
    llave.store(0, cu::memory_order_release);
}
// endregion
