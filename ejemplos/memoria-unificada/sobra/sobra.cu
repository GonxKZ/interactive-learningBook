#include <algorithm>
#include <chrono>
#include <cstdio>

__global__ void doblar(float *x, size_t n) {
    for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += gridDim.x * blockDim.x) x[i] *= 2;
}

int main() {
    const size_t MIB = 1 << 20, HUECO = 1024 * MIB;
    size_t libre, total;
    cudaMemGetInfo(&libre, &total);
    // region: llenar
    void *relleno;  // que solo quede un gigabyte
    cudaMalloc(&relleno, (libre - HUECO) / MIB * MIB);
    // endregion
    cudaMemGetInfo(&libre, &total);
    std::printf("quedan %zu MiB libres en la GPU\n\n%-12s %18s %18s\n", libre / MIB, "se piden", "con cudaMalloc", "cada pasada, ms");
    for (size_t mib : {512, 768, 1024, 1280, 1536}) {
        void *normal;
        const bool cabe = cudaMalloc(&normal, mib * MIB) == cudaSuccess;
        if (cabe) cudaFree(normal);
        float *x;
        cudaMallocManaged(&x, mib * MIB);
        const size_t n = mib * MIB / sizeof(float);
        double menor = 1e9;
        for (int vez = 0; vez < 5; ++vez) {
            auto antes = std::chrono::steady_clock::now();
            doblar<<<288, 256>>>(x, n);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
            if (vez > 0) menor = std::min(menor, t.count());
        }
        std::printf("%5zu MiB    %18s %18.1f\n", mib, cabe ? "sí" : "no cabe", menor);
        cudaFree(x);
    }
}
