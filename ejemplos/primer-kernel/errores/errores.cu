#include <cstdio>

__global__ void suma(const float* a, const float* b, float* c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];
}

void di(const char* quien, cudaError_t error) { printf("%-24s %s\n", quien, cudaGetErrorName(error)); }

int main(int argc, char**) {
    const int n = 1000;
    float *a, *otro;
    cudaMalloc(&a, n * sizeof(float));
    if (argc == 1) {
        // region: configuracion
        suma<<<1, 1025>>>(a, a, a, n);
        di("cudaDeviceSynchronize", cudaDeviceSynchronize());
        di("cudaGetLastError", cudaGetLastError());
        di("cudaGetLastError", cudaGetLastError());
        // endregion
    } else {
        // region: dentro
        suma<<<4, 256>>>(a, nullptr, a, n);
        di("cudaGetLastError", cudaGetLastError());
        di("cudaDeviceSynchronize", cudaDeviceSynchronize());
        di("cudaGetLastError", cudaGetLastError());
        di("cudaMalloc", cudaMalloc(&otro, sizeof(float)));
        // endregion
    }
}
