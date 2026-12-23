#include <cstdio>
#include <vector>

// region: kernel
__global__ void suma(const float* a, const float* b, float* c, int n) {
    int salto = gridDim.x * blockDim.x;
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += salto)
        c[i] = a[i] + b[i];
}
// endregion

int main() {
    const int n = 1'000'000;
    std::vector<float> a(n), b(n), c(n);
    for (int i = 0; i < n; i++) a[i] = i % 1000, b[i] = i % 7;
    float *ga, *gb, *gc;
    cudaMalloc(&ga, n * sizeof(float));
    cudaMalloc(&gb, n * sizeof(float));
    cudaMalloc(&gc, n * sizeof(float));
    cudaMemcpy(ga, a.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    cudaMemcpy(gb, b.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    // region: lanza
    for (int bloques : {1, 36, 216, 3907}) {
        // endregion
        cudaMemset(gc, 0, n * sizeof(float));
        for (int vez = 0; vez < 200; vez++) suma<<<bloques, 256>>>(ga, gb, gc, n);
        float mejor = 1e9;
        for (int vez = 0; vez < 50; vez++) {
            cudaEventRecord(antes);
            suma<<<bloques, 256>>>(ga, gb, gc, n);
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            if (ms < mejor) mejor = ms;
        }
        cudaMemcpy(c.data(), gc, n * sizeof(float), cudaMemcpyDeviceToHost);
        int mal = 0;
        for (int i = 0; i < n; i++) mal += c[i] != a[i] + b[i];
        printf("%4d bloques: mal %d, %4.0f microsegundos\n", bloques, mal, mejor * 1000);
    }
}
