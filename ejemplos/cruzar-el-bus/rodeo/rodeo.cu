#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>

double milis(auto &&hacer) {
    auto antes = std::chrono::steady_clock::now();
    hacer();
    cudaDeviceSynchronize();
    std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    const size_t MIB = 1 << 20, BYTES = 256 * MIB, TROZO = MIB;
    char *corriente = static_cast<char *>(std::malloc(BYTES)), *fijada, *bufer[2], *gpu;
    cudaMallocHost(&fijada, BYTES);
    cudaMalloc(&gpu, BYTES);
    std::memset(corriente, 1, BYTES);
    std::memset(fijada, 1, BYTES);
    cudaEvent_t enviado[2];
    for (int turno = 0; turno < 2; ++turno) {
        cudaMallocHost(&bufer[turno], TROZO);
        cudaEventCreate(&enviado[turno]);
    }
    double menor[5] = {1e9, 1e9, 1e9, 1e9, 1e9};
    auto probar = [&](int cual, auto &&hacer) { menor[cual] = std::min(menor[cual], milis(hacer)); };
    for (int vez = 0; vez < 60; ++vez) {
        probar(0, [&] { std::memcpy(fijada, corriente, BYTES); });
        probar(1, [&] { cudaMemcpy(gpu, fijada, BYTES, cudaMemcpyHostToDevice); });
        probar(2, [&] {
            // region: por-turnos
            for (size_t hecho = 0; hecho < BYTES; hecho += TROZO) {
                std::memcpy(bufer[0], corriente + hecho, TROZO);
                cudaMemcpy(gpu + hecho, bufer[0], TROZO, cudaMemcpyHostToDevice);
            }
            // endregion
        });
        probar(3, [&] {
            // region: a-la-vez
            for (size_t hecho = 0, turno = 0; hecho < BYTES; hecho += TROZO, turno = 1 - turno) {
                cudaEventSynchronize(enviado[turno]);  // que la GPU ya se haya llevado lo que había en este
                std::memcpy(bufer[turno], corriente + hecho, TROZO);
                cudaMemcpyAsync(gpu + hecho, bufer[turno], TROZO, cudaMemcpyHostToDevice, 0);
                cudaEventRecord(enviado[turno], 0);
            }
            // endregion
        });
        probar(4, [&] { cudaMemcpy(gpu, corriente, BYTES, cudaMemcpyHostToDevice); });
    }
    std::printf("primera mitad, de malloc a la fijada   %6.1f ms\n", menor[0]);
    std::printf("segunda mitad, de la fijada a la GPU   %6.1f ms\n", menor[1]);
    std::printf("por turnos, con un trozo de 1 MiB      %6.1f ms\n", menor[2]);
    std::printf("a la vez, con dos trozos de 1 MiB      %6.1f ms\n", menor[3]);
    std::printf("cudaMemcpy desde malloc                %6.1f ms\n", menor[4]);
}
