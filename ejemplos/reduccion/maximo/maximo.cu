#include <algorithm>
#include <climits>
#include <cstdio>
#include <vector>

// region: kernel
__device__ int maximo_del_warp(int x) {
    for (int d = 16; d > 0; d /= 2)
        x = max(x, __shfl_down_sync(0xffffffff, x, d));
    return x;
}

__global__ void maximo(const int *datos, int *total, int cuantos) {
    int mio = INT_MIN;
    for (unsigned i = blockIdx.x * blockDim.x + threadIdx.x; i < cuantos;
         i += gridDim.x * blockDim.x)
        mio = max(mio, datos[i]);
    mio = maximo_del_warp(mio);
    if (threadIdx.x % 32 == 0) atomicMax(total, mio);
}
// endregion

int main() {
    const int cuantos = 1'000'003;
    std::vector<int> v(cuantos);
    for (int i = 0; i < cuantos; i++) v[i] = -5 - (i * 37LL) % 1'000'003;
    const int neutro = INT_MIN;
    int *datos, *total, copia;
    cudaMalloc(&datos, cuantos * sizeof(int));
    cudaMalloc(&total, sizeof(int));
    cudaMemcpy(datos, v.data(), cuantos * sizeof(int), cudaMemcpyHostToDevice);
    cudaMemcpy(total, &neutro, sizeof(int), cudaMemcpyHostToDevice);
    maximo<<<216, 256>>>(datos, total, cuantos);
    cudaMemcpy(&copia, total, sizeof(int), cudaMemcpyDeviceToHost);
    std::printf("GPU %d, CPU %d\n", copia, *std::max_element(v.begin(), v.end()));
}
