#include <chrono>
#include <cstdio>

using Reloj = std::chrono::steady_clock;

double micros(Reloj::time_point antes, Reloj::time_point despues) {
    return std::chrono::duration<double, std::micro>(despues - antes).count();
}

int main() {
    const size_t MIB = 1 << 20;
    char *cpu, *gpu;
    cudaMallocHost(&cpu, MIB);
    cudaMalloc(&gpu, MIB);
    std::printf("%10s %12s %12s %12s %12s\n", "", "dar", "que lleguen", "enterarse", "");
    std::printf("%10s %12s %12s %12s %12s\n", "bytes", "la orden", "los datos", "del final", "todo, us");
    for (size_t bytes : {size_t(4), size_t(4096), size_t(65536), MIB}) {
        double orden = 0, viaje = 0, final = 0, menor = 1e9;
        for (int vez = 0; vez < 4000; ++vez) {
            const char nuevo = vez % 2 + 1;
            cudaMemset(gpu, nuevo, bytes);
            cudaDeviceSynchronize();
            // region: reparto
            const volatile char *ultimo = cpu + bytes - 1;
            auto antes = Reloj::now();
            cudaMemcpyAsync(cpu, gpu, bytes, cudaMemcpyDeviceToHost, 0);
            auto pedida = Reloj::now();
            while (*ultimo != nuevo) {}  // la CPU mira su propia memoria hasta que cambia el último byte
            auto llegan = Reloj::now();
            cudaDeviceSynchronize();
            auto despues = Reloj::now();
            // endregion
            if (micros(antes, despues) < menor) {
                menor = micros(antes, despues);
                orden = micros(antes, pedida);
                viaje = micros(pedida, llegan);
                final = micros(llegan, despues);
            }
        }
        std::printf("%10zu %12.1f %12.1f %12.1f %12.1f\n", bytes, orden, viaje, final, menor);
    }
}
