#include <cstdio>
#include <vector>

// region: cpu
void suma_en_la_cpu(const float* a, const float* b, float* c, int n) {
    for (int i = 0; i < n; i++)
        c[i] = a[i] + b[i];
}
// endregion

// region: kernel
__global__ void suma(const float* a, const float* b, float* c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];
}
// endregion

int main() {
    const int n = 1'000'000;
    std::vector<float> a(n), b(n), c(n), bien(n);
    for (int i = 0; i < n; i++) a[i] = i % 1000, b[i] = i % 7;
    suma_en_la_cpu(a.data(), b.data(), bien.data(), n);

    // region: lanzar
    float *ga, *gb, *gc;
    cudaMalloc(&ga, n * sizeof(float));
    cudaMalloc(&gb, n * sizeof(float));
    cudaMalloc(&gc, n * sizeof(float));
    cudaMemcpy(ga, a.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    cudaMemcpy(gb, b.data(), n * sizeof(float), cudaMemcpyHostToDevice);

    suma<<<(n + 255) / 256, 256>>>(ga, gb, gc, n);

    cudaMemcpy(c.data(), gc, n * sizeof(float), cudaMemcpyDeviceToHost);
    cudaFree(ga);
    cudaFree(gb);
    cudaFree(gc);
    // endregion

    int distintos = 0;
    for (int i = 0; i < n; i++) distintos += c[i] != bien[i];
    printf("el último da %.0f, y %.0f en la CPU. Distintos: %d de %d\n", c[n - 1], bien[n - 1], distintos, n);
}
