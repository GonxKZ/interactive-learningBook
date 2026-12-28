// Busca una nota muy débil dentro de dieciséis millones de medidas con ruido.
#include <cstdio>
#include <cublas_v2.h>
#include <cufft.h>
#include <curand.h>
#include "reloj.h"

constexpr int N = 1 << 24, NOTA = 1'234'567;
constexpr float FUERZA = 0.01f;  // la nota mide cien veces menos que el ruido

__global__ void sumar_nota(float *senal) {
    const unsigned i = blockIdx.x * blockDim.x + threadIdx.x;
    const unsigned vuelta = (unsigned long long)NOTA * i % N;
    senal[i] += FUERZA * cospif(2.0f * vuelta / N);
}

// Lo que tarda la primera vez que se prepara, otra igual, y lo que tarda en usarse.
template <class Crear, class Destruir, class Usar>
void fila(const char *nombre, Crear crear, Destruir destruir, Usar usar) {
    const double primera = tarda(crear);
    destruir();
    const double otra = tarda(crear);
    std::printf("%-24s %10.1f %10.1f %10.1f\n", nombre, primera, otra, la_mejor(usar));
}

int tiempos(float *senal, cufftComplex *frecuencias) {
    curandGenerator_t azar;
    cufftHandle plan;
    cublasHandle_t algebra;
    int donde;
    std::printf("%-24s %10s %10s %10s\n", "ms", "preparar", "otra vez", "usar");
    fila("cuRAND, el ruido",
         [&] { curandCreateGenerator(&azar, CURAND_RNG_PSEUDO_PHILOX4_32_10); },
         [&] { curandDestroyGenerator(azar); },
         [&] { curandGenerateNormal(azar, senal, N, 0, 1); });
    fila("cuFFT, las frecuencias", [&] { cufftPlan1d(&plan, N, CUFFT_R2C, 1); },
         [&] { cufftDestroy(plan); }, [&] { cufftExecR2C(plan, senal, frecuencias); });
    fila("cuBLAS, la mayor", [&] { cublasCreate(&algebra); }, [&] { cublasDestroy(algebra); },
         [&] { cublasIcamax(algebra, N / 2, frecuencias + 1, 1, &donde); });
    return 0;
}

int main(int cuantos, char **) {
    float *senal;
    cufftComplex *frecuencias;
    cudaMalloc(&senal, N * sizeof(float));
    cudaMalloc(&frecuencias, (N / 2 + 1) * sizeof(cufftComplex));
    if (cuantos > 1) return tiempos(senal, frecuencias);

    // region: preparar
    curandGenerator_t azar;
    cufftHandle plan;
    cublasHandle_t algebra;
    curandCreateGenerator(&azar, CURAND_RNG_PSEUDO_PHILOX4_32_10);
    cufftPlan1d(&plan, N, CUFFT_R2C, 1);
    cublasCreate(&algebra);
    // endregion

    // region: buscar
    curandGenerateNormal(azar, senal, N, 0, 1);       // el ruido
    sumar_nota<<<N / 256, 256>>>(senal);              // la nota
    cufftExecR2C(plan, senal, frecuencias);           // cuánto hay de cada una
    int donde;
    cublasIcamax(algebra, N / 2, frecuencias + 1, 1, &donde);  // la mayor
    // endregion

    float todas;
    cufftComplex suya;
    cublasScasum(algebra, N / 2, frecuencias + 1, 1, &todas);
    cudaMemcpy(&suya, frecuencias + donde, sizeof suya, cudaMemcpyDeviceToHost);
    std::printf("la frecuencia que mas se oye: %d\n", donde);
    std::printf("se oye %.0f veces mas que la media\n",
                (fabsf(suya.x) + fabsf(suya.y)) / (todas / (N / 2)));

    size_t bytes;
    cufftGetSize(plan, &bytes);
    std::printf("el plan ocupa %zu MiB\n", bytes >> 20);
}
