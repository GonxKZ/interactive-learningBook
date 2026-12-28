// Lo que se equivocan las funciones de CUDA y lo que tardan.
#include <cmath>
#include <cstdio>
#include "reloj.h"

struct Peor { double en_ulp, a_secas; };

struct Seno { __device__ float operator()(float x) { return sinf(x); } };
struct SenoRapido { __device__ float operator()(float x) { return __sinf(x); } };
struct Expo { __device__ float operator()(float x) { return expf(x); } };
struct ExpoRapida { __device__ float operator()(float x) { return __expf(x); } };

__device__ double exacta(Seno, double x) { return sin(x); }
__device__ double exacta(SenoRapido, double x) { return sin(x); }
__device__ double exacta(Expo, double x) { return exp(x); }
__device__ double exacta(ExpoRapida, double x) { return exp(x); }

constexpr int PRUEBAS = 1 << 24;

// Compara con la de double, que se equivoca mucho menos de lo que cabe en un float.
template <class Funcion> __global__ void medir(float desde, float hasta, double *peor) {
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < PRUEBAS; i += gridDim.x * blockDim.x) {
        const float x = desde + (hasta - desde) * (float(i) / PRUEBAS);
        const double bien = exacta(Funcion{}, x);
        const float sale = Funcion{}(x), redondeada = fabsf(float(bien));
        const double resta = fabs(sale - bien);
        const double ulp = double(nextafterf(redondeada, INFINITY)) - redondeada;
        auto *bits = reinterpret_cast<unsigned long long *>(peor);
        const double valores[2] = {resta / ulp, resta};
        // Entre dos positivos, es mayor el que tiene los bits mayores.
        for (int k = 0; k < 2; k++)
            atomicMax(&bits[k], *reinterpret_cast<const unsigned long long *>(&valores[k]));
    }
}

template <class Funcion> __global__ void muchas(float *y, int vueltas) {
    float x = threadIdx.x * 1e-3f, suma = 0;
    for (int v = 0; v < vueltas; v++) suma += Funcion{}(x), x += 1e-4f;
    if (suma == 1.5f) *y = suma;
}

template <class Funcion> void fila(const char *nombre, float hasta) {
    double *peor;
    float *y;
    cudaMalloc(&peor, 16);
    cudaMalloc(&y, 4);
    cudaMemset(peor, 0, 16);
    medir<Funcion><<<36 * 48, 256>>>(-hasta, hasta, peor);
    Peor suyo;
    cudaMemcpy(&suyo, peor, 16, cudaMemcpyDeviceToHost);
    const double ms = la_mejor([&] { muchas<Funcion><<<36 * 12, 256>>>(y, 1 << 14); });
    std::printf("%-8s %12.1f %16.1e %12.2f\n", nombre, suyo.en_ulp, suyo.a_secas, ms);
}

// region: casos
__global__ void casos(const float *entra, float *sale) {
    sale[0] = sinf(entra[0]);
    sale[1] = 1024 / entra[1];
    sale[2] = expf(entra[2]);
    sale[3] = entra[3] + entra[3];
}
// endregion

int main() {
    std::printf("%-8s %12s %16s %12s\n", "", "peor, en ulp", "peor, a secas", "ms");
    fila<Seno>("sinf", 3.14159265f);
    fila<SenoRapido>("__sinf", 3.14159265f);
    fila<Expo>("expf", 10);
    fila<ExpoRapida>("__expf", 10);

    float entra[4] = {1e5f, 0x1p127f, 1, 0x1p-130f}, sale[4], *de, *a;
    cudaMalloc(&de, 16);
    cudaMalloc(&a, 16);
    cudaMemcpy(de, entra, 16, cudaMemcpyHostToDevice);
    casos<<<1, 1>>>(de, a);
    cudaMemcpy(sale, a, 16, cudaMemcpyDeviceToHost);
    std::printf("\nsinf(100000)        %.9g\n", sale[0]);
    std::printf("1024 / 2^127        %.9g\n", sale[1]);
    std::printf("expf(1)             %.9g\n", sale[2]);
    std::printf("2^-130 + 2^-130     %.9g\n", sale[3]);
}
