#include <cstdio>
#include <vector>

// region: kernel
__global__ void avanza(float* x, const float* v, int n, float dt) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) x[i] += v[i] * dt;
}
// endregion

// region: main
int main() {
    const int n = 1000;
    const size_t bytes = n * sizeof(float);
    std::vector<float> posiciones(n, 1.0f), velocidades(n, 3.0f);
    float *x, *v;
    cudaMalloc(&x, bytes);
    cudaMalloc(&v, bytes);
    cudaMemcpy(x, posiciones.data(), bytes, cudaMemcpyHostToDevice);
    cudaMemcpy(v, velocidades.data(), bytes, cudaMemcpyHostToDevice);
    for (int paso = 0; paso < 10; paso++)
        avanza<<<(n + 255) / 256, 256>>>(x, v, n, 0.5f);
    cudaMemcpy(posiciones.data(), x, bytes, cudaMemcpyDeviceToHost);
    printf("%s\n", cudaGetErrorName(cudaGetLastError()));
    printf("la primera está en %.1f y la última en %.1f\n", posiciones[0], posiciones[n - 1]);
}
// endregion
