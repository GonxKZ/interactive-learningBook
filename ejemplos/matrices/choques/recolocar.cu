#include <algorithm>
#include <cstdio>
#include <cstring>
#include <vector>

constexpr int N = 4096, LADO = 128, HONDO = 8, HILOS = 256, SM = 128;

// region: sitio
// Los cuartetos pares van delante, 0, 2, 4… 14, y los impares detrás.
template <bool RECOLOCAR>
__device__ int sitio(int cuarteto) {
    if constexpr (!RECOLOCAR) return cuarteto;
    return (cuarteto & 16) | (cuarteto & 1) << 3 | (cuarteto >> 1 & 7);
}
// endregion

template <int ANCHO, bool RECOLOCAR>
__global__ void __launch_bounds__(HILOS, 2)  // que quepan dos bloques en cada SM
multiplicar(int n, const float *A, const float *B, float *C, long long *reloj) {
    int sm;
    asm volatile("mov.u32 %0, %%smid;" : "=r"(sm));
    if (threadIdx.x == 0) atomicMin(&reloj[2 * sm], clock64());
    __shared__ float4 a[HONDO][LADO / 4], b[HONDO][LADO / 4];
    constexpr int ALTO = 32 / ANCHO, POR_FILA = 16 / ANCHO;
    const int t = threadIdx.x, warp = t / 32, carril = t % 32;
    const int fila = (warp / POR_FILA * ALTO + carril / ANCHO) * 8;
    const int columna = (warp % POR_FILA * ANCHO + carril % ANCHO) * 8;
    A += blockIdx.y * LADO * n;
    B += blockIdx.x * LADO;
    C += blockIdx.y * LADO * n + blockIdx.x * LADO;
    auto cuatro = [](const float *p) { return *reinterpret_cast<const float4 *>(p); };
    const int primero = sitio<RECOLOCAR>(columna / 4);
    constexpr int AL_SEGUNDO = RECOLOCAR ? 8 : 1;
    float suma[8][8] = {};
    for (int k0 = 0; k0 < n; k0 += HONDO) {
        const float4 v = cuatro(&A[t / 2 * n + k0 + t % 2 * 4]);
        float *en_a = reinterpret_cast<float *>(a[t % 2 * 4]) + t / 2;
        en_a[0] = v.x, en_a[LADO] = v.y, en_a[2 * LADO] = v.z, en_a[3 * LADO] = v.w;
        b[t / 32][sitio<RECOLOCAR>(carril)] = cuatro(&B[(k0 + t / 32) * n + carril * 4]);
        __syncthreads();
#pragma unroll
        for (int k = 0; k < HONDO; k++) {
            const float4 a0 = a[k][fila / 4], a1 = a[k][fila / 4 + 1], b0 = b[k][primero], b1 = b[k][primero + AL_SEGUNDO];
            const float de_a[8] = {a0.x, a0.y, a0.z, a0.w, a1.x, a1.y, a1.z, a1.w};
            const float de_b[8] = {b0.x, b0.y, b0.z, b0.w, b1.x, b1.y, b1.z, b1.w};
            for (int i = 0; i < 8; i++)
                for (int j = 0; j < 8; j++) suma[i][j] += de_a[i] * de_b[j];
        }
        __syncthreads();
    }
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j += 4)
            *reinterpret_cast<float4 *>(&C[(fila + i) * n + columna + j]) =
                make_float4(suma[i][j], suma[i][j + 1], suma[i][j + 2], suma[i][j + 3]);
    asm volatile("mov.u32 %0, %%smid;" : "=r"(sm));
    atomicMax(&reloj[2 * sm + 1], clock64());
}

using Kernel = void (*)(int, const float *, const float *, float *, long long *);
struct Version {
    const char *warp, *b;
    Kernel kernel;
    double millones = 1e9;
};

int main() {
    const size_t numeros = size_t(N) * N;
    std::vector<float> h(numeros), buena(numeros), otra(numeros);
    float *A, *B, *C;
    long long *reloj, leido[2 * SM];
    for (float **p : {&A, &B, &C}) cudaMalloc(p, numeros * sizeof(float));
    cudaMalloc(&reloj, sizeof(leido));
    unsigned z = 1;
    for (float *p : {A, B}) {
        for (float &x : h) z = z * 1664525u + 1013904223u, x = (z >> 9) / 4194304.0f - 1.0f;
        cudaMemcpy(p, h.data(), numeros * sizeof(float), cudaMemcpyHostToDevice);
    }
    Version v[] = {{"16 x 128", "", multiplicar<16, false>},      {"16 x 128", "recolocada", multiplicar<16, true>},
                   {"32 x 64", "", multiplicar<8, false>},        {"32 x 64", "recolocada", multiplicar<8, true>},
                   {"64 x 32", "", multiplicar<4, false>}};
    bool iguales = true;
    for (int intento = 0; intento <= 25; intento++)
        for (Version &x : v) {
            for (int s = 0; s < SM; s++) leido[2 * s] = 1LL << 62, leido[2 * s + 1] = 0;
            cudaMemcpy(reloj, leido, sizeof(leido), cudaMemcpyHostToDevice);
            x.kernel<<<dim3(N / LADO, N / LADO), HILOS>>>(N, A, B, C, reloj);
            cudaMemcpy(leido, reloj, sizeof(leido), cudaMemcpyDeviceToHost);
            if (intento == 0) {
                cudaMemcpy(otra.data(), C, numeros * sizeof(float), cudaMemcpyDeviceToHost);
                if (&x == v) buena = otra;
                iguales = iguales && std::memcmp(otra.data(), buena.data(), numeros * sizeof(float)) == 0;
                continue;
            }
            std::vector<double> por_sm;
            for (int s = 0; s < SM; s++)
                if (leido[2 * s + 1]) por_sm.push_back((leido[2 * s + 1] - leido[2 * s]) / 1e6);
            std::nth_element(por_sm.begin(), por_sm.begin() + por_sm.size() / 2, por_sm.end());
            x.millones = std::min(x.millones, por_sm[por_sm.size() / 2]);
        }
    std::printf("%-10s %-12s %s\n", "warp", "B", "millones de ciclos en cada SM");
    for (const Version &x : v) std::printf("%-10s %-12s %10.1f\n", x.warp, x.b, x.millones);
    std::printf("%s\n", iguales ? "los cinco resultados son iguales" : "hay resultados distintos");
}
