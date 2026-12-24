#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>
#include <vector>

const int SM = 36, CABEN = 48, HILOS = 1024, WARPS = HILOS / 32;
struct Visita { int sm; long long entra, sale; };

// region: kernel
__global__ void trabajar(Visita *visitas, int vueltas, bool desigual, float a, float b) {
    const long long entra = clock64();
    if (desigual) vueltas = 2 * vueltas * (blockIdx.x + 1) / gridDim.x;  // de casi nada al doble
    float x = threadIdx.x;
    for (int i = 0; i < vueltas; i++) x = x * a + b;
    int sm;
    asm("mov.u32 %0, %%smid;" : "=r"(sm));
    if (threadIdx.x % 32 == 0 || x == 1.5f)
        visitas[blockIdx.x * WARPS + threadIdx.x / 32] = {sm, entra, clock64()};
}
// endregion

Visita *visitas;

double milisegundos(int bloques, int vueltas, bool desigual) {
    double menor = 1e9;
    for (int vez = 0; vez < 60; vez++) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        trabajar<<<bloques, HILOS>>>(visitas, vueltas, desigual, 0.999f, 0.001f);
        cudaDeviceSynchronize();
        std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, ms.count());
    }
    return menor;
}

// region: alcanzada
// Los ciclos que han pasado dentro todos los warps, entre los que habrían cabido.
double alcanzada(int bloques) {
    std::vector<Visita> todas(bloques * WARPS);
    cudaMemcpy(todas.data(), visitas, todas.size() * sizeof(Visita),
               cudaMemcpyDeviceToHost);
    double dentro = 0, dura = 0;
    for (int sm = 0; sm < SM; sm++) {
        long long primero = 1ll << 62, ultimo = 0;
        for (const Visita &una : todas) {
            if (una.sm != sm) continue;
            dentro += una.sale - una.entra;
            primero = std::min(primero, una.entra);
            ultimo = std::max(ultimo, una.sale);
        }
        dura = std::max(dura, double(ultimo - primero));
    }
    return 100 * dentro / (SM * CABEN * dura);
}
// endregion

int main(int cuantos, char **textos) {
    cudaMalloc(&visitas, 2304 * WARPS * sizeof(Visita));
    for (int vez = 0; vez < 10; vez++) milisegundos(SM, 1 << 15, false);
    const int vueltas = 1 << 19;
    if (cuantos > 1 && std::strcmp(textos[1], "iguales") == 0) {
        std::printf("bloques    ms   ocupacion alcanzada\n");
        for (int bloques : {1, 18, 36, 37, 72, 73, 108, 109, 360, 361}) {
            const double ms = milisegundos(bloques, vueltas, false);
            std::printf("%7d %5.2f %12.0f %%\n", bloques, ms, alcanzada(bloques));
        }
        return 0;
    }
    std::printf("            iguales                desiguales\n");
    std::printf("bloques    ms   alcanzada         ms   alcanzada\n");
    for (int parte : {1, 2, 4, 8, 16, 64}) {
        std::printf("%7d", SM * parte);
        for (bool desigual : {false, true}) {
            const double ms = milisegundos(SM * parte, vueltas / parte, desigual);
            std::printf(" %5.2f %9.0f %%    ", ms, alcanzada(SM * parte));
        }
        std::printf("\n");
    }
}
