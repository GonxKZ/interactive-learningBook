#include <algorithm>
#include <chrono>
#include <cstdint>
#include <cstdio>

__global__ void usar(char *memoria) { memoria[0] = 1; }

double micros(auto &&hacer) {
    double menor = 1e9;
    for (int vez = 0; vez < 30; ++vez) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        for (int k = 0; k < 100; ++k) hacer();
        cudaDeviceSynchronize();
        std::chrono::duration<double, std::micro> t = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, t.count() / 100);
    }
    return menor;
}

int main() {
    cudaStream_t cola;
    cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    char *memoria;
    const size_t MIB = 1 << 20;
    std::printf("%6s %16s %16s %20s %20s\n", "", "", "", "Async, esperando", "Async, esperando");
    std::printf("%6s %16s %16s %20s %20s\n", "MiB", "cudaMalloc", "Async", "en cada vuelta", "y con umbral");
    for (size_t mib : {1, 16, 256}) {
        cudaMemPool_t reserva;
        cudaDeviceGetDefaultMemPool(&reserva, 0);
        uint64_t umbral = 0;
        cudaMemPoolSetAttribute(reserva, cudaMemPoolAttrReleaseThreshold, &umbral);
        const double normal = micros([&] {
            // region: normal
            cudaMalloc(&memoria, mib * MIB);
            usar<<<1, 1, 0, cola>>>(memoria);
            cudaFree(memoria);
            // endregion
        });
        auto en_orden = [&] {
            // region: en-orden
            cudaMallocAsync(&memoria, mib * MIB, cola);
            usar<<<1, 1, 0, cola>>>(memoria);
            cudaFreeAsync(memoria, cola);
            // endregion
        };
        const double seguidas = micros(en_orden);
        const double esperando = micros([&] { en_orden(), cudaStreamSynchronize(cola); });
        // region: umbral
        umbral = UINT64_MAX;
        cudaMemPoolSetAttribute(reserva, cudaMemPoolAttrReleaseThreshold, &umbral);
        // endregion
        const double guardando = micros([&] { en_orden(), cudaStreamSynchronize(cola); });
        std::printf("%6zu %13.1f us %13.1f us %17.1f us %17.1f us\n", mib, normal, seguidas, esperando, guardando);
    }
}
