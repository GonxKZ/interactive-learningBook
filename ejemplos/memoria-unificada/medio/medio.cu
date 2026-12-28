#include <algorithm>
#include <chrono>
#include <cstdio>

const size_t N = 64 << 20;  // 256 MiB de float

__global__ void doblar(float *x) {
    for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i < N; i += gridDim.x * blockDim.x) x[i] *= 2;
}

int main() {
    std::printf("la CPU llena      el primer kernel, ms\n");
    for (int por_ciento : {100, 50, 0}) {
        double menor = 1e9;
        for (int vez = 0; vez < 15; ++vez) {
            float *x;
            cudaMallocManaged(&x, N * sizeof(float));  // nueva cada vez
            for (size_t i = 0; i < N * por_ciento / 100; ++i) x[i] = 1;
            auto antes = std::chrono::steady_clock::now();
            doblar<<<288, 256>>>(x);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
            menor = std::min(menor, t.count());
            cudaFree(x);
        }
        std::printf("%10d %% %26.1f\n", por_ciento, menor);
    }
}
