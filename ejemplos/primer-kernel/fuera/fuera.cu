#include <cstdio>
#include <vector>

// region: kernel
__global__ void suma(const float* a, const float* b, float* c) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    c[i] = a[i] + b[i];  // sin preguntar si le toca algo
}
// endregion

int main() {
    // region: main
    const int n = 1000;
    float *a, *c, *vecina;
    cudaMalloc(&a, 2 * n * sizeof(float));
    cudaMalloc(&c, n * sizeof(float));
    cudaMalloc(&vecina, n * sizeof(float));
    cudaMemset(a, 0, 2 * n * sizeof(float));
    cudaMemset(vecina, 0xff, n * sizeof(float));
    suma<<<5, 256>>>(a, a, c);
    // endregion
    printf("lanzar: %s\n", cudaGetErrorName(cudaGetLastError()));
    printf("esperar: %s\n", cudaGetErrorName(cudaDeviceSynchronize()));
    std::vector<int> aqui(n);
    cudaMemcpy(aqui.data(), vecina, n * sizeof(int), cudaMemcpyDeviceToHost);
    int cambiados = 0;
    for (int x : aqui) cambiados += x != -1;
    printf("la vecina está a %td bytes, y le han cambiado %d números\n", (char*)vecina - (char*)c, cambiados);
}
