#include <algorithm>
#include <chrono>
#include <cstdio>
#include <utility>

const int SM = 36, HILOS = 256, BLOQUES = 4 * SM;

// region: kernel
// Con cada 16 bytes que lee hace FFMAS. Son FFMAS / 8 FLOP por byte.
template <int FFMAS>
__global__ void leer_y_calcular(const float4 *x, float *y, int trozo,
                                int vueltas, float a, float b) {
    x += blockIdx.x * trozo;
    float suma[4] = {};
    for (int v = 0; v < vueltas; v++)
        for (int i = threadIdx.x; i < trozo; i += HILOS) {
            float4 leido = x[i];
            float s[4] = {leido.x, leido.y, leido.z, leido.w};
#pragma unroll
            for (int j = 4; j < FFMAS; j += 4)
                for (float &uno : s) uno = uno * a + b;
            for (int c = 0; c < 4; c++) suma[c] = fmaf(s[c], a, suma[c]);
        }
    if (suma[0] + suma[1] + suma[2] + suma[3] == 1.5f) *y = suma[0];
}
// endregion

float4 *x;
float *y;

// Los TFLOP/s de leer `bytes` en total, repartidos entre los bloques.
template <int FFMAS>
double teraflops(size_t bytes, int vueltas) {
    const int trozo = bytes / 16 / BLOQUES / HILOS * HILOS;
    double menor = 1e9;
    for (int vez = 0; vez < 12; vez++) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        leer_y_calcular<FFMAS><<<BLOQUES, HILOS>>>(x, y, trozo, vueltas, 0.999f, 0.001f);
        cudaDeviceSynchronize();
        std::chrono::duration<double> s = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, s.count());
    }
    return 2.0 * FFMAS * trozo * BLOQUES * vueltas / menor / 1e12;
}

template <int FFMAS>
void fila() {
    const double memoria = teraflops<FFMAS>(size_t(1) << 30, 1);
    const double l2 = teraflops<FFMAS>(16 << 20, 64);
    const double l1 = teraflops<FFMAS>(2 << 20, 2000);
    std::printf("%8.1f %10.2f %9.2f %9.2f\n", FFMAS / 8.0, memoria, l2, l1);
}

int main() {
    cudaMalloc(&x, size_t(1) << 30);
    cudaMalloc(&y, sizeof(float));
    cudaMemset(x, 0, size_t(1) << 30);
    for (int vez = 0; vez < 10; vez++) teraflops<256>(size_t(1) << 30, 1);
    std::printf("            TFLOP/s, con los datos en la\n");
    std::printf("FLOP/byte     memoria        L2        L1\n");
    [&]<int... E>(std::integer_sequence<int, E...>) { (fila<4 << E>(), ...); }(std::integer_sequence<int, 0, 2, 4, 6, 8, 10>{});
}
