// region: directo
/** Cuántas partículas hay en cada celda. `celda[i]` es la de la partícula i. */
__global__ void directo(const unsigned char *celda, int *cuenta) {
    atomicAdd(&cuenta[celda[blockIdx.x * blockDim.x + threadIdx.x]], 1);
}
// endregion

// region: iguales
/** Los carriles del warp con la misma celda se juntan, y suma uno por todos. */
__global__ void por_iguales(const unsigned char *celda, int *cuenta) {
    int mia = celda[blockIdx.x * blockDim.x + threadIdx.x];
    unsigned iguales = __match_any_sync(0xffffffff, mia);
    int primero = __ffs(iguales) - 1;
    if (threadIdx.x % 32 == primero) atomicAdd(&cuenta[mia], __popc(iguales));
}
// endregion

// region: copia
/** Cada bloque cuenta en su copia, y al final la suma a la de todos. */
template <int CELDAS>
__global__ void con_copia(const unsigned char *celda, int *cuenta, int cuantas) {
    __shared__ int propia[CELDAS];
    for (int c = threadIdx.x; c < CELDAS; c += blockDim.x) propia[c] = 0;
    __syncthreads();
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < cuantas; i += gridDim.x * blockDim.x)
        atomicAdd(&propia[celda[i]], 1);
    __syncthreads();
    for (int c = threadIdx.x; c < CELDAS; c += blockDim.x) atomicAdd(&cuenta[c], propia[c]);
}
// endregion
