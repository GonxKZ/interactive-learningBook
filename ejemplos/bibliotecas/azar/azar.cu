// Números al azar con cuRAND y sin ella.
#include <cmath>
#include <cstdio>
#include <cstring>
#include <curand.h>
#include <curand_kernel.h>
#include <random>
#include <vector>
#include "philox.h"
#include "reloj.h"

__global__ void comparar(int hilos, int *distintos) {
    const unsigned i = blockIdx.x * blockDim.x + threadIdx.x;
    const uint4 turno = {i, i * 7u, i ^ 0x5555u, 3u};
    const uint2 semilla = {i * 31u, 1234u};
    const uint4 mio = philox(turno, semilla);
    const uint4 suyo = curand_Philox4x32_10(turno, semilla);
    if (mio.x != suyo.x || mio.y != suyo.y || mio.z != suyo.z || mio.w != suyo.w)
        atomicAdd(distintos, 1);
}

__device__ int dentro(float x, float y) { return x * x + y * y < 1; }

// Los números ya están en la memoria: primero todas las x y después todas las y.
__global__ void contar(const float *u, long long n, int *caen) {
    int mios = 0;
    for (long long i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += gridDim.x * blockDim.x)
        mios += dentro(u[i], u[n + i]);
    atomicAdd(caen, mios);
}

// region: en-el-kernel
__global__ void contar_sin_memoria(long long n, int *caen) {
    int mios = 0;
    const int hilos = gridDim.x * blockDim.x;
    long long i = blockIdx.x * blockDim.x + threadIdx.x;
    for (; i < n / 2; i += hilos) {  // cada turno son dos puntos
        const uint4 u = philox({unsigned(i), 0, 0, 0}, {1234, 0});
        const float a = 0x1p-32f;  // de entero a un número entre 0 y 1
        mios += dentro(a * u.x, a * u.y) + dentro(a * u.z, a * u.w);
    }
    atomicAdd(caen, mios);
}
// endregion

constexpr double PI = 3.14159265358979;
int *cuenta;

template <class Kernel> double pi_con(Kernel lanzar, long long n) {
    cudaMemset(cuenta, 0, sizeof(int));
    lanzar();
    int caen;
    cudaMemcpy(&caen, cuenta, sizeof caen, cudaMemcpyDeviceToHost);
    return 4.0 * caen / n;
}

int main() {
    constexpr long long N = 1 << 26;
    float *u;
    cudaMalloc(&u, 2 * N * sizeof(float));
    cudaMalloc(&cuenta, sizeof(int));

    std::printf("%-14s %10s %10s %8s\n", "2^27 numeros", "preparar", "generar", "GB/s");
    const struct { const char *nombre; curandRngType tipo; } todos[] = {
        {"XORWOW", CURAND_RNG_PSEUDO_XORWOW},
        {"Philox", CURAND_RNG_PSEUDO_PHILOX4_32_10},
        {"MTGP32", CURAND_RNG_PSEUDO_MTGP32},
        {"MRG32k3a", CURAND_RNG_PSEUDO_MRG32K3A},
        {"Sobol", CURAND_RNG_QUASI_SOBOL32},
    };
    for (auto &uno : todos) {
        curandGenerator_t g;
        const double antes = tarda([&] {
            curandCreateGenerator(&g, uno.tipo);
            curandGenerateSeeds(g);
        });
        const double ms = la_mejor([&] { curandGenerateUniform(g, u, 2 * N); });
        std::printf("%-14s %7.1f ms %7.2f ms %8.0f\n", uno.nombre, antes, ms, 8 * N / ms / 1e6);
        curandDestroyGenerator(g);
    }
    std::vector<float> en_cpu(1 << 24);
    std::mt19937 clasico(1234);
    std::uniform_real_distribution<float> entre(0, 1);
    const auto antes = std::chrono::steady_clock::now();
    for (float &x : en_cpu) x = entre(clasico);
    const std::chrono::duration<double, std::milli> cpu = std::chrono::steady_clock::now() - antes;
    std::printf("%-14s %10s %7.0f ms\n", "un hilo de CPU", "", 8 * cpu.count());

    std::printf("\n");
    // region: los-mismos
    curandGenerator_t gpu, cpu_tambien;
    curandCreateGenerator(&gpu, CURAND_RNG_PSEUDO_PHILOX4_32_10);
    curandCreateGeneratorHost(&cpu_tambien, CURAND_RNG_PSEUDO_PHILOX4_32_10);
    curandSetPseudoRandomGeneratorSeed(gpu, 7);
    curandSetPseudoRandomGeneratorSeed(cpu_tambien, 7);
    // endregion
    std::vector<float> uno(1 << 20), otro(1 << 20);
    curandGenerateUniform(gpu, u, uno.size());
    curandGenerateUniform(cpu_tambien, otro.data(), otro.size());
    cudaMemcpy(uno.data(), u, uno.size() * sizeof(float), cudaMemcpyDeviceToHost);
    std::printf("el mismo generador en la GPU y en la CPU: %s\n",
                std::memcmp(uno.data(), otro.data(), uno.size() * 4) ? "distintos" : "los mismos numeros");
    cudaMemset(cuenta, 0, sizeof(int));
    comparar<<<1 << 16, 1024>>>(1 << 26, cuenta);
    int distintos;
    cudaMemcpy(&distintos, cuenta, sizeof distintos, cudaMemcpyDeviceToHost);
    std::printf("nuestro Philox y el de cuRAND, 2^26 turnos: %d distintos\n", distintos);

    std::printf("\n%-26s %8s\n", "pi con 2^26 puntos", "ms");
    const auto con_memoria = [&] {
        curandGenerateUniform(gpu, u, 2 * N);
        contar<<<288, 256>>>(u, N, cuenta);
    };
    const auto sin_memoria = [&] { contar_sin_memoria<<<288, 256>>>(N, cuenta); };
    std::printf("%-26s %8.2f\n", "cuRAND y otro kernel", la_mejor(con_memoria));
    std::printf("%-26s %8.2f\n", "generando en el kernel", la_mejor(sin_memoria));

    std::printf("\n%10s %14s %14s\n", "puntos", "al azar", "con Sobol");
    for (int bits = 10; bits <= 26; bits += 4) {
        const long long n = 1ll << bits;
        double cuadrados = 0;
        for (int v = 0; v < 64; v++) {
            const double e = pi_con(
                [&] {
                    curandGenerateUniform(gpu, u, 2 * n);
                    contar<<<288, 256>>>(u, n, cuenta);
                },
                n) - PI;
            cuadrados += e * e / 64;
        }
        curandGenerator_t sobol;
        curandCreateGenerator(&sobol, CURAND_RNG_QUASI_SOBOL32);
        curandSetQuasiRandomGeneratorDimensions(sobol, 2);
        const double e = pi_con(
            [&] {
                curandGenerateUniform(sobol, u, 2 * n);
                contar<<<288, 256>>>(u, n, cuenta);
            },
            n) - PI;
        std::printf("%10lld %14.7f %14.7f\n", n, std::sqrt(cuadrados), std::fabs(e));
        curandDestroyGenerator(sobol);
    }
}
