#include <algorithm>
#include <chrono>
#include <cstdio>

const size_t N = 64 << 20, PAGINA = 1024, PAGINAS = N / PAGINA;  // 256 MiB, de float

__global__ void doblar(float *x) {
    for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i < N; i += gridDim.x * blockDim.x) x[i] *= 2;
}

double milis(auto &&hacer) {
    auto antes = std::chrono::steady_clock::now();
    hacer();
    std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    float *x;
    cudaMallocManaged(&x, N * sizeof(float));
    for (size_t i = 0; i < N; ++i) x[i] = 1;
    auto kernel = [&] {
        doblar<<<288, 256>>>(x);
        cudaDeviceSynchronize();
    };
    std::printf("%16s %18s %18s\n", "toca la CPU", "la CPU tarda, ms", "el kernel, ms");
    for (size_t cuantas : {0, 1, 16, 256, 4096, 65536}) {
        double cpu = 1e9, gpu = 1e9;
        for (int vez = 0; vez < 10; ++vez) {
            kernel();  // todo vuelve a la GPU
            // region: tocar
            cpu = std::min(cpu, milis([&] {
                for (size_t k = 0; k < cuantas; ++k) x[k * (PAGINAS / cuantas) * PAGINA] = 1;
            }));
            gpu = std::min(gpu, milis(kernel));
            // endregion
        }
        std::printf("%8zu páginas %18.2f %18.2f\n", cuantas, cpu, gpu);
    }
}
