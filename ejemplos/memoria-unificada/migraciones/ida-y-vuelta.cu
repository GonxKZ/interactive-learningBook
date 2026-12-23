#include <cstdio>

const size_t N = 16 << 20;  // 64 MiB de float

__global__ void doblar(float *x) {
    for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i < N; i += gridDim.x * blockDim.x) x[i] *= 2;
}

int main(int cuantos, char **) {
    // region: ida-y-vuelta
    float *x;
    cudaMallocManaged(&x, N * sizeof(float));
    for (size_t i = 0; i < N; ++i) x[i] = 1;
    if (cuantos > 1) cudaMemPrefetchAsync(x, N * sizeof(float), {cudaMemLocationTypeDevice, 0}, 0);
    doblar<<<288, 256>>>(x);
    cudaDeviceSynchronize();
    float suma = 0;
    for (size_t i = 0; i < N; ++i) suma += x[i];
    // endregion
    std::printf("%g\n", suma);
}
