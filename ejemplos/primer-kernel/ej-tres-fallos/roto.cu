#include <cstdio>
#include <vector>

__global__ void dobla(float* x, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) x[i] *= 2;
}

int main() {
    // region: main
    const int n = 1000;
    std::vector<float> aqui(n, 1.0f);
    float* x;
    cudaMalloc(&x, n);
    cudaMemcpy(x, aqui.data(), n, cudaMemcpyHostToDevice);
    dobla<<<n / 256, 256>>>(x, n);
    cudaMemcpy(aqui.data(), x, n, cudaMemcpyDeviceToHost);
    // endregion
    int doblados = 0;
    for (float este : aqui) doblados += este == 2;
    printf("%s. Doblados: %d de %d\n", cudaGetErrorName(cudaGetLastError()), doblados, n);
}
