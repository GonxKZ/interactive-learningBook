// Las frecuencias de una grabación de 16 bits: con tres kernels, o con todo dentro de cuFFT.
#include <cmath>
#include <cstdio>
#include <cufftXt.h>
#include <vector>
#include "dentro.h"
#include "reloj.h"

constexpr int N = 1 << 24;

// region: antes
__global__ void a_float(const short *grabado, float *x) {
    const unsigned i = blockIdx.x * blockDim.x + threadIdx.x;
    x[i] = grabado[i] * (0.5f - 0.5f * cospif(2.0f * i / N));
}
// endregion

// region: despues
__global__ void potencia(const cufftComplex *z, float *p) {
    const unsigned i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i <= N / 2) p[i] = z[i].x * z[i].x + z[i].y * z[i].y;
}
// endregion

int main() {
    std::vector<short> grabacion(N);
    for (int i = 0; i < N; i++) grabacion[i] = (i * 2654435761u >> 16) % 2001 - 1000;
    short *grabado;
    float *x, *p, *p_dentro;
    cufftComplex *z;
    cudaMalloc(&grabado, N * sizeof(short));
    cudaMalloc(&x, N * sizeof(float));
    cudaMalloc(&z, (N / 2 + 1) * sizeof *z);
    cudaMalloc(&p, (N / 2 + 1) * sizeof(float));
    cudaMalloc(&p_dentro, (N / 2 + 1) * sizeof *z);  // cuFFT la usa también de borrador
    cudaMemcpy(grabado, grabacion.data(), N * sizeof(short), cudaMemcpyHostToDevice);

    cufftHandle plan;
    cufftPlan1d(&plan, N, CUFFT_R2C, 1);
    const double aparte = la_mejor([&] {
        // region: aparte
        a_float<<<N / 256, 256>>>(grabado, x);
        cufftExecR2C(plan, x, z);
        potencia<<<N / 512 + 1, 256>>>(z, p);
        // endregion
    });
    const double sola = la_mejor([&] { cufftExecR2C(plan, x, z); });

    // region: juntos
    cufftHandle fundido;
    size_t bytes;
    cufftCreate(&fundido);
    cufftXtSetJITCallback(fundido, "leer", dentro, sizeof dentro,
                          CUFFT_CB_LD_REAL, nullptr);
    cufftXtSetJITCallback(fundido, "guardar", dentro, sizeof dentro,
                          CUFFT_CB_ST_COMPLEX, nullptr);
    const auto como = cufftMakePlan1d(fundido, N, CUFFT_R2C, 1, &bytes);
    // endregion
    if (como != CUFFT_SUCCESS) return std::printf("cuFFT contesta %d\n", como);
    const double junto = la_mejor([&] {
        cufftExecR2C(fundido, reinterpret_cast<float *>(grabado),
                     reinterpret_cast<cufftComplex *>(p_dentro));
    });
    std::vector<float> uno(N / 2 + 1), otro(N / 2 + 1);
    cudaMemcpy(uno.data(), p, uno.size() * 4, cudaMemcpyDeviceToHost);
    cudaMemcpy(otro.data(), p_dentro, otro.size() * 4, cudaMemcpyDeviceToHost);
    double mayor = 0, resta = 0;
    for (size_t i = 0; i < uno.size(); i++) {
        mayor = std::max(mayor, double(uno[i]));
        resta = std::max(resta, double(std::fabs(uno[i] - otro[i])));
    }
    std::printf("solo la transformada       %5.2f ms\n", sola);
    std::printf("las tres llamadas          %5.2f ms\n", aparte);
    std::printf("con las otras dos dentro   %5.2f ms\n", junto);
    std::printf("se separan, como mucho, %.0e del mayor\n", resta / mayor);
}
