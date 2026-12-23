#include <cstdio>
#include <vector>

// region: kernel
__global__ void avanza(float *x, const float *v, int n, float dt) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) x[i] += v[i] * dt;
}
// endregion

// region: anfitrion
int main() {
    constexpr int n = 1000;
    std::vector<float> posiciones(n, 1.0f), velocidades(n, 3.0f);
    float *x, *v;
    cudaMalloc(&x, n * sizeof(float));
    cudaMalloc(&v, n * sizeof(float));
    cudaMemcpy(x, posiciones.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    cudaMemcpy(v, velocidades.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    avanza<<<4, 256>>>(x, v, n, 0.5f);
    cudaMemcpy(posiciones.data(), x, n * sizeof(float), cudaMemcpyDeviceToHost);
    if (cudaError_t error = cudaGetLastError()) {
        std::printf("%d: %s\n", error, cudaGetErrorString(error));
        return 1;
    }
    std::printf("la última está en %.1f\n", posiciones[n - 1]);
}
// endregion
