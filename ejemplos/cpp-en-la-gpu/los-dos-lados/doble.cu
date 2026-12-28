#include <cstdio>

// region: tres
int mas_uno(int x) { return x + 1; }

__host__ __device__ int diez_veces(int x) { return mas_uno(x) * 10; }

__global__ void kernel(int *x) { *x = diez_veces(*x); }
// endregion

int main() {
    int a = 4, *x;
    std::printf("en la CPU: %d\n", diez_veces(a));
    cudaMalloc(&x, sizeof a);
    cudaMemcpy(x, &a, sizeof a, cudaMemcpyHostToDevice);
    kernel<<<1, 1>>>(x);
    cudaError_t error = cudaMemcpy(&a, x, sizeof a, cudaMemcpyDeviceToHost);
    std::printf("en la GPU: %d, %s\n", a, cudaGetErrorString(error));
}
