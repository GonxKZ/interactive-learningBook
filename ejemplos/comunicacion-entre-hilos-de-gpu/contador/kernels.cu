// region: perdidas
__global__ void a_mano(int *contador) { ++*contador; }
// endregion

// region: buenas
__global__ void con_atomico(int *contador) { atomicAdd(contador, 1); }
// endregion

// region: referencia
#include <cuda/atomic>

__global__ void con_referencia(int *contador) {
    cuda::atomic_ref<int, cuda::thread_scope_device> visto_por_todos(*contador);
    visto_por_todos.fetch_add(1, cuda::memory_order_relaxed);
}
// endregion

// region: turno
/** Cada hilo coge un número distinto. */
__global__ void coge_turno(int *siguiente, int *turno) {
    turno[blockIdx.x * blockDim.x + threadIdx.x] = atomicAdd(siguiente, 1);
}
// endregion
