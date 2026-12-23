#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>

const size_t N = 64 << 20, BYTES = N * sizeof(float);  // 256 MiB

// region: kernel
__global__ void doblar(float *x) {
    for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i < N; i += gridDim.x * blockDim.x) x[i] *= 2;
}
// endregion

double milis(auto &&hacer) {
    cudaDeviceSynchronize();
    auto antes = std::chrono::steady_clock::now();
    hacer();
    cudaDeviceSynchronize();
    std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

struct Fila { const char *que; double menor = 1e9; };

int main() {
    // region: pedir
    float *x;
    cudaMallocManaged(&x, BYTES);
    // endregion
    float *gpu, *fijada, *corriente = static_cast<float *>(std::malloc(BYTES));
    cudaMalloc(&gpu, BYTES);
    cudaMallocHost(&fijada, BYTES);
    std::memset(fijada, 0, BYTES);
    Fila filas[] = {{"gestionada: el primer kernel"}, {"            el segundo"},
                    {"cudaMalloc: copiar"}, {"            el kernel"},
                    {"gestionada: prefetch"}, {"            el kernel"},
                    {"malloc:     el primer kernel"}, {"            el segundo"}};
    auto apunta = [&](int cual, auto &&hacer) { filas[cual].menor = std::min(filas[cual].menor, milis(hacer)); };
    for (int vez = 0; vez < 25; ++vez) {
        // region: gestionada
        for (size_t i = 0; i < N; ++i) x[i] = 1;  // la llena la CPU
        apunta(0, [&] { doblar<<<288, 256>>>(x); });
        apunta(1, [&] { doblar<<<288, 256>>>(x); });
        // endregion
        apunta(2, [&] { cudaMemcpy(gpu, fijada, BYTES, cudaMemcpyHostToDevice); });
        apunta(3, [&] { doblar<<<288, 256>>>(gpu); });
        for (size_t i = 0; i < N; ++i) x[i] = 1;
        // region: prefetch
        apunta(4, [&] { cudaMemPrefetchAsync(x, BYTES, {cudaMemLocationTypeDevice, 0}, 0); });
        apunta(5, [&] { doblar<<<288, 256>>>(x); });
        // endregion
        for (size_t i = 0; i < N; ++i) corriente[i] = 1;
        apunta(6, [&] { doblar<<<288, 256>>>(corriente); });
        apunta(7, [&] { doblar<<<288, 256>>>(corriente); });
    }
    for (const Fila &fila : filas) std::printf("%-30s %8.1f ms\n", fila.que, fila.menor);
}
