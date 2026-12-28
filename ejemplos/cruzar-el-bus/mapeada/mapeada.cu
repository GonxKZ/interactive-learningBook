#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>

const size_t N = 64 << 20;  // 256 MiB de float

// region: kernel
// Lee uno de cada tantos, las veces que se le diga. No sabe en qué memoria están.
__global__ void leer(const volatile float *x, float *y, size_t paso, int veces) {
    float suma = 0;
    size_t todos = gridDim.x * blockDim.x;
    for (int vez = 0; vez < veces; ++vez)
        for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i * paso < N; i += todos) suma += x[i * paso];
    if (suma == 1.5f) *y = suma;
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

int main() {
    float *cpu, *gpu, *y;
    cudaMallocHost(&cpu, N * sizeof(float));
    cudaMalloc(&gpu, N * sizeof(float));
    cudaMalloc(&y, sizeof(float));
    std::memset(cpu, 0, N * sizeof(float));
    std::printf("%22s %18s %18s\n", "", "leer de la CPU, ms", "copiar y leer, ms");
    auto fila = [&](const char *nombre, size_t paso, int veces) {
        double directa = 1e9, copiando = 1e9;
        for (int vez = 0; vez < 15; ++vez) {
            // region: las-dos-maneras
            directa = std::min(directa, milis([&] { leer<<<288, 256>>>(cpu, y, paso, veces); }));
            copiando = std::min(copiando, milis([&] {
                cudaMemcpy(gpu, cpu, N * sizeof(float), cudaMemcpyHostToDevice);
                leer<<<288, 256>>>(gpu, y, paso, veces);
            }));
            // endregion
        }
        std::printf("%-22s %18.2f %18.2f\n", nombre, directa, copiando);
    };
    fila("todos, una vez", 1, 1);
    fila("todos, dos veces", 1, 2);
    fila("todos, diez veces", 1, 10);
    fila("uno de cada 8", 8, 1);
    fila("uno de cada 16", 16, 1);
    fila("uno de cada 64", 64, 1);
    fila("uno de cada 1024", 1024, 1);
}
