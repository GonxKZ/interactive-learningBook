#include <cuda/atomic>

// region: corriente
__global__ void espera(const int *aviso, int *visto) {
    while (*aviso == 0) {}
    *visto = 1;
}
// endregion

// region: atomica
__global__ void espera_bien(int *aviso, int *visto) {
    while (cuda::atomic_ref<int, cuda::thread_scope_device>(*aviso).load(cuda::memory_order_relaxed) == 0) {}
    *visto = 1;
}
// endregion

// region: recoge
__global__ void espera_y_recoge(int *aviso, const int *carta, int *visto) {
    cuda::atomic_ref<int, cuda::thread_scope_device> a(*aviso);
    while (a.load(cuda::memory_order_relaxed) == 0) {}
    cuda::atomic_thread_fence(cuda::memory_order_acquire, cuda::thread_scope_device);
    *visto = *carta;
}
// endregion
