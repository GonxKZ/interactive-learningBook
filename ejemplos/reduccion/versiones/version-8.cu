// region: warp
__device__ int sumar_warp(int x) {
    for (int d = 16; d > 0; d /= 2) x += __shfl_down_sync(0xffffffff, x, d);
    return x;
}
// endregion

// region: kernel
__global__ void version_8(const int *datos, int *suma, int cuantos) {
    __shared__ int de_cada_warp[32];
    unsigned carril = threadIdx.x % 32, warp = threadIdx.x / 32;
    int mia = 0;
    for (unsigned i = blockIdx.x * blockDim.x + threadIdx.x; i < cuantos;
         i += gridDim.x * blockDim.x)
        mia += datos[i];
    mia = sumar_warp(mia);
    if (carril == 0) de_cada_warp[warp] = mia;
    __syncthreads();
    if (warp == 0) {
        mia = sumar_warp(carril < blockDim.x / 32 ? de_cada_warp[carril] : 0);
        if (carril == 0) atomicAdd(suma, mia);
    }
}
// endregion
