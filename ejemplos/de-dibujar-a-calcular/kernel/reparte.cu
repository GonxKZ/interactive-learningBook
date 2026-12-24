#include <cstdio>
#include <vector>

// region: kernel
__global__ void da_la_vuelta(const float* a, float* sale, int n) {
    int yo = blockIdx.x * blockDim.x + threadIdx.x;
    if (yo < n) sale[n - 1 - yo] = a[yo];
}
// endregion

int main() {
    const int n = 1024 * 1024;
    std::vector<float> numeros(n);
    for (int i = 0; i < n; i++) numeros[i] = i % 1000;
    float *a, *sale;
    cudaMalloc(&a, n * sizeof(float));
    cudaMalloc(&sale, n * sizeof(float));
    cudaMemcpy(a, numeros.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    da_la_vuelta<<<n / 256, 256>>>(a, sale, n);
    std::vector<float> vuelta(n);
    cudaMemcpy(vuelta.data(), sale, n * sizeof(float), cudaMemcpyDeviceToHost);

    int mal = 0;
    for (int i = 0; i < n; i++) mal += vuelta[i] != numeros[n - 1 - i];
    printf("el primero vale %.0f, que era el último. Fuera de sitio hay %d\n", vuelta[0], mal);
}
