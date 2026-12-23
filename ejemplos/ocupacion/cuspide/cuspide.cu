#include <algorithm>
#include <chrono>
#include <cstdio>
#include <utility>

const int SM = 36;
const unsigned LINEAS = 1 << 24;  // de 128 bytes, 2 GiB en total
float *x, *y;
unsigned desde = 0;

// region: kernel
template <int FFMAS>
__global__ void mezclar(const float *x, float *y, unsigned desde,
                        int vueltas, float a, float b) {
    const unsigned warps = gridDim.x * blockDim.x / 32;
    unsigned linea = desde + (blockIdx.x * blockDim.x + threadIdx.x) / 32;
    float s = 0;
    for (int i = 0; i < vueltas; i++) {
        s += x[linea % LINEAS * 32 + threadIdx.x % 32];
        for (int j = 1; j < FFMAS; j++) s = s * a + b;
        // sin la última FFMA no sabe qué leer
        linea += warps + (s == 1.5f);
    }
    if (s == 2.5f) *y = s;
}
// endregion

// Las lecturas que hace un SM en un nanosegundo, contando una por warp.
template <int FFMAS>
double lecturas(int warps) {
    const int bloques = warps > 32 ? 2 : 1, hilos = 32 * warps / bloques;
    const int vueltas = std::max(40, 300000 / (300 + 2 * FFMAS));
    double menor = 1e9;
    for (int vez = 0; vez < 10; vez++) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        mezclar<FFMAS><<<SM * bloques, hilos>>>(x, y, desde, vueltas, 0.999f, 0.001f);
        cudaDeviceSynchronize();
        std::chrono::duration<double, std::nano> ns = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, ns.count());
        desde += SM * warps * vueltas;  // para no releer lo que queda en la L2
    }
    return double(warps) * vueltas / menor;
}

template <int FFMAS>
void fila() {
    double suyas[25], mayor = 0;
    for (int i = 1; i <= 24; i++) mayor = std::max(mayor, suyas[i] = lecturas<FFMAS>(2 * i));
    int hacen_falta = 1;
    while (suyas[hacen_falta] < 0.9 * mayor) hacen_falta++;
    // region: little
    const double ns_leer = 287, ns_ffma = 4.04 / 2.4;
    const double cuenta = mayor * (ns_leer + FFMAS * ns_ffma);
    // endregion
    std::printf("%6d %11.0f %9.1f %10d %10.0f\n", FFMAS, SM * mayor * 128,
                SM * mayor * 64 * FFMAS / 1e3, 2 * hacen_falta, cuenta);
}

int main() {
    cudaMalloc(&x, size_t(LINEAS) * 128);
    cudaMalloc(&y, sizeof(float));
    cudaMemset(x, 0, size_t(LINEAS) * 128);
    for (int vez = 0; vez < 100; vez++) lecturas<64>(32);
    std::printf("  FFMA por                              warps que hacen falta\n");
    std::printf("   lectura      GB/s   TFLOP/s     medidos  segun Little\n");
    [&]<int... E>(std::integer_sequence<int, E...>) { (fila<1 << E>(), ...); }(std::integer_sequence<int, 0, 2, 4, 5, 6, 7, 8, 9, 10, 12>{});
}
