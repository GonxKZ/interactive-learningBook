#include <algorithm>
#include <cstdio>
#include <vector>

const int PASOS = 16384;

// region: ffma
__global__ void ffma(float *y, long long *ciclos) {
    float x = y[0], a = y[1], b = y[2];
    long long antes = clock64();
    for (int p = 0; p < PASOS; p++) x = x * a + b;
    ciclos[0] = clock64() - antes;
    y[0] = x;
}
// endregion

// region: seguir
// Cada número dice dónde está el siguiente.
__device__ unsigned seguir(const unsigned *x, unsigned i) {
    for (int p = 0; p < PASOS; p++) i = x[i];
    return i;
}
// endregion

__global__ void en_la_global(const unsigned *x, unsigned *donde, long long *ciclos) {
    unsigned i = seguir(x, *donde);  // la primera pasada deja los datos en la caché, si caben
    long long antes = clock64();
    i = seguir(x, i);
    ciclos[0] = clock64() - antes;
    *donde = i;  // la vez siguiente continúa desde aquí
}

__global__ void en_la_compartida(unsigned *donde, long long *ciclos) {
    __shared__ unsigned x[1024];
    for (int i = 0; i < 1024; i++) x[i] = (i + 33) % 1024;
    long long antes = clock64();
    unsigned i = seguir(x, *donde);
    ciclos[0] = clock64() - antes;
    *donde = i;
}

long long *ciclos;

template <class F>
void medir(const char *nombre, F lanzar) {
    long long menor = 1ll << 60, este;
    for (int vez = 0; vez < 30; vez++) {
        lanzar();
        cudaMemcpy(&este, ciclos, sizeof este, cudaMemcpyDeviceToHost);
        menor = std::min(menor, este);
    }
    std::printf("%-24s %6.1f\n", nombre, double(menor) / PASOS);
}

int main() {
    const unsigned linea = 32, todos = 1u << 28;  // 1 GiB, en líneas de 128 bytes
    unsigned *x, *donde;
    float *y;
    cudaMalloc(&x, size_t(todos) * 4);
    cudaMalloc(&donde, sizeof(unsigned));
    cudaMalloc(&y, 3 * sizeof(float));
    cudaMalloc(&ciclos, sizeof(long long));
    cudaMemset(donde, 0, sizeof(unsigned));
    cudaMemset(y, 0, 3 * sizeof(float));
    auto encadenar = [&](unsigned cuantos) {
        std::vector<unsigned> cadena(cuantos);
        for (unsigned l = 0; l < cuantos / linea; l++)
            cadena[l * linea] = (l * 5 + 1) % (cuantos / linea) * linea;
        cudaMemset(donde, 0, sizeof(unsigned));
        cudaMemcpy(x, cadena.data(), size_t(cuantos) * 4, cudaMemcpyHostToDevice);
    };
    std::printf("                         ciclos\n");
    medir("una FFMA", [&] { ffma<<<1, 1>>>(y, ciclos); });
    medir("leer de la compartida", [&] { en_la_compartida<<<1, 1>>>(donde, ciclos); });
    encadenar(32 << 8);
    medir("leer de la L1", [&] { en_la_global<<<1, 1>>>(x, donde, ciclos); });
    encadenar(1 << 18);
    medir("leer de la L2", [&] { en_la_global<<<1, 1>>>(x, donde, ciclos); });
    encadenar(todos);
    medir("leer de la DRAM", [&] { en_la_global<<<1, 1>>>(x, donde, ciclos); });
}
