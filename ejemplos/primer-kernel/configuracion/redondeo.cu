#include <cstdio>
#include <vector>

__global__ void pone_uno(int* a, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) a[i] = 1;
}

int main() {
    // region: lanza
    for (int n : {1024, 1000, 100}) {
        int* a;
        cudaMalloc(&a, n * sizeof(int));
        cudaMemset(a, 0, n * sizeof(int));
        pone_uno<<<n / 256, 256>>>(a, n);
        // endregion
        cudaError_t error = cudaGetLastError();
        std::vector<int> aqui(n);
        cudaMemcpy(aqui.data(), a, n * sizeof(int), cudaMemcpyDeviceToHost);
        int hechos = 0;
        for (int x : aqui) hechos += x;
        printf("n = %4d, %d bloques: hechos %4d, %s\n", n, n / 256, hechos, cudaGetErrorName(error));
        cudaFree(a);
    }
}
