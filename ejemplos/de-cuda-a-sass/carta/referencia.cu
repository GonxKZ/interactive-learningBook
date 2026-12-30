#include <cuda/atomic>

__global__ void mira(int *carta, int *despues) {
    cuda::atomic_ref<int, cuda::thread_scope_device> compartida(*carta);
    *despues = compartida.load(cuda::memory_order_relaxed);
}
