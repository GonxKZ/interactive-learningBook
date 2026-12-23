// region: carril
__device__ int carril() {
    int numero;
    asm("mov.u32 %0, %%laneid;" : "=r"(numero));
    return numero;
}

__global__ void marca(int *x) {
    x[threadIdx.x] = carril() * 7 + 1;
}
// endregion
