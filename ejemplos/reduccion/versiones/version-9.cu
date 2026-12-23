// region: kernel
__global__ void version_9(const int4 *datos, int *suma, int cuantos) {
    __shared__ int de_cada_warp[32];
    unsigned carril = threadIdx.x % 32, warp = threadIdx.x / 32;
    int mia = 0;
    for (unsigned i = blockIdx.x * blockDim.x + threadIdx.x; i < cuantos / 4;
         i += gridDim.x * blockDim.x) {
        int4 v = datos[i];
        mia += v.x + v.y + v.z + v.w;
    }
    mia = __reduce_add_sync(0xffffffff, mia);
    if (carril == 0) de_cada_warp[warp] = mia;
    __syncthreads();
    if (warp == 0) {
        mia = carril < blockDim.x / 32 ? de_cada_warp[carril] : 0;
        mia = __reduce_add_sync(0xffffffff, mia);
        if (carril == 0) atomicAdd(suma, mia);
    }
}
// endregion
