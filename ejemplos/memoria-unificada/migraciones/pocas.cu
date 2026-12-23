const size_t N = 16 << 20, PAGINA = 1024;  // 64 MiB, en páginas de 1024 float

__global__ void doblar(float *x) {
    for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i < N; i += gridDim.x * blockDim.x) x[i] *= 2;
}

int main(int cuantos, char **) {
    float *x;
    cudaMallocManaged(&x, N * sizeof(float));
    doblar<<<288, 256>>>(x);  // nacen en la GPU
    cudaDeviceSynchronize();
    // region: tocar
    const size_t cada = cuantos > 1 ? 64 : 1;  // en páginas
    for (size_t p = 0; p < 256; ++p) x[p * cada * PAGINA] = 1;
    // endregion
}
