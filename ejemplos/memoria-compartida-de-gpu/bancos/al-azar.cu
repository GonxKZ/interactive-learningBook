#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
#include <set>
#include <vector>

const int HILOS = 512, VECES = 500, PALABRAS = 4096, PATRONES = 400;

__device__ float sumar(float2 q) { return q.x + q.y; }
__device__ float sumar(float4 q) { return q.x + q.y + q.z + q.w; }

template <class V>
__global__ void leer(long long *ciclos, float *y, const int *sitio) {
    constexpr int CUANTOS = PALABRAS * 4 / sizeof(V), SALTO = 512 * 4 / sizeof(V);
    __shared__ V hoja[CUANTOS];
    __shared__ long long empieza, acaba;
    for (int k = threadIdx.x; k < CUANTOS; k += HILOS) hoja[k] = {};
    if (threadIdx.x == 0) empieza = 1LL << 62, acaba = 0;
    const int mio = sitio[threadIdx.x % 32];
    __syncthreads();
    float suma = 0;
    long long antes = clock64();
#pragma unroll 1
    for (int k = 0; k < VECES; ++k)
#pragma unroll
        for (int u = 0; u < 4; ++u) suma += sumar(hoja[mio + (k + 2 * u) % 8 * SALTO]);
    y[threadIdx.x] = suma;
    atomicMin(&empieza, antes);
    atomicMax(&acaba, clock64());
    __syncthreads();
    if (threadIdx.x == 0) *ciclos = acaba - empieza;
}

int pasadas(const std::vector<int> &sitio, int ancho, int carriles) {
    int total = 0;
    for (int grupo = 0; grupo < 32; grupo += carriles) {
        std::set<int> piden[32];
        for (int c = grupo; c < grupo + carriles; ++c)
            for (int p = 0; p < ancho; ++p) piden[(sitio[c] * ancho + p) % 32].insert(sitio[c] * ancho + p);
        std::size_t peor = 0;
        for (const auto &banco : piden) peor = std::max(peor, banco.size());
        total += int(peor);
    }
    return total;
}

long long *ciclos;
float *y;
int *sitio;

template <class V>
double medir(const std::vector<int> &pide) {
    long long suyos;
    cudaMemcpy(sitio, pide.data(), 32 * sizeof(int), cudaMemcpyHostToDevice);
    for (int vez = 0; vez < 2; ++vez) leer<V><<<1, HILOS>>>(ciclos, y, sitio);
    cudaMemcpy(&suyos, ciclos, sizeof suyos, cudaMemcpyDeviceToHost);
    return double(suyos) / VECES / 4 / (HILOS / 32);
}

template <class V>
void contrastar() {
    constexpr int ANCHO = sizeof(V) / 4;
    std::mt19937 azar(7);
    int fallan[4] = {};
    const int grupos[] = {32, 16, 8, 4};
    for (int i = 0; i < PATRONES; ++i) {
        const int separados = 1 << azar() % (ANCHO == 2 ? 4 : 3);
        std::vector<int> pide(512 / ANCHO / separados);
        for (int j = 0; j < int(pide.size()); ++j) pide[j] = j * separados;
        if (i % 3 > 0) std::shuffle(pide.begin(), pide.end(), azar);
        pide.resize(32);  // 32 direcciones, todas distintas
        const double medidos = medir<V>(pide);
        for (int g = 0; g < 4; ++g) fallan[g] += std::abs(medidos - std::max(pasadas(pide, ANCHO, grupos[g]), 2)) > 0.5;
    }
    std::printf("%2zu bytes", sizeof(V));
    for (int f : fallan) std::printf("%12d", f);
    std::printf("\n");
}

// Dos direcciones que chocan, repartidas de varias maneras entre los 32 carriles.
void repetir(const char *nombre, int seguidos) {
    std::vector<int> pide(32);
    for (int c = 0; c < 32; ++c) pide[c] = c / seguidos % 2 * 8;
    std::printf("%-24s %7d %9.1f\n", nombre, pasadas(pide, 4, 8), medir<float4>(pide));
}

int main() {
    cudaMalloc(&ciclos, sizeof *ciclos);
    cudaMalloc(&y, HILOS * sizeof *y);
    cudaMalloc(&sitio, 32 * sizeof *sitio);
    std::printf("Patrones de %d en los que la cuenta se aparta mas de medio ciclo\n", PATRONES);
    std::printf("carriles         32          16           8           4\n");
    contrastar<float2>();
    contrastar<float4>();
    std::printf("\nDos float4 que chocan    pasadas    ciclos\n");
    repetir("uno si y otro no", 1);
    repetir("de dos en dos", 2);
    repetir("de tres en tres", 3);
    repetir("de cuatro en cuatro", 4);
}
