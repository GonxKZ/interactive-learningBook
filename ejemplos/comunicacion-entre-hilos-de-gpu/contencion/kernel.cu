// region: kernel
/** Los hilos se reparten entre `cuantos` contadores, que están cada `paso` enteros. */
__global__ void reparte(int *contadores, int cuantos, int paso) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    atomicAdd(&contadores[i % cuantos * paso], 1);
}
// endregion

/** El mismo contador para todos, dicho de forma que el compilador lo sepa. */
__global__ void uno_solo(int *contador) { atomicAdd(contador, 1); }

// region: bloque
/** Cada bloque lleva su cuenta y al final la suma a la de todos. */
__global__ void por_bloque(int *contador) {
    __shared__ int del_bloque;
    if (threadIdx.x == 0) del_bloque = 0;
    __syncthreads();
    atomicAdd(&del_bloque, 1);
    __syncthreads();
    if (threadIdx.x == 0) atomicAdd(contador, del_bloque);
}
// endregion

__global__ void nada(int *contador) { if (contador == nullptr) *contador = 1; }
