#include <cstdio>

// region: pregunta
__global__ void norma(long *x) { *x = __cplusplus; }
// endregion

int main() {
    long gpu, *x;
    cudaMalloc(&x, sizeof *x);
    norma<<<1, 1>>>(x);
    cudaMemcpy(&gpu, x, sizeof gpu, cudaMemcpyDeviceToHost);
    std::printf("CPU %ld, GPU %ld\n", __cplusplus, gpu);
}
