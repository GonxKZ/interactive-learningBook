// La misma transformada en la GPU, con cuFFT, y en la CPU, con FFTW.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <cufft.h>
#include <random>
#include <vector>
#include "fftw.h"
#include "reloj.h"

template <class Trabajo> double en_la_cpu(Trabajo trabajo, int veces) {
    using reloj = std::chrono::steady_clock;
    double mejor = 1e30;
    for (int v = 0; v < veces; v++) {
        const auto antes = reloj::now();
        trabajo();
        const std::chrono::duration<double, std::milli> ms = reloj::now() - antes;
        mejor = std::min(mejor, ms.count());
    }
    return mejor;
}

int main() {
    fftwf_init_threads();
    std::mt19937 generador(7);
    std::uniform_real_distribution<float> entre(-1, 1);
    double plan_gpu = 0, plan_cpu = 0, distinto = 0;

    std::printf("%-10s %22s %22s\n", "", "FFTW, con hilos", "cuFFT");
    std::printf("%10s %11s%11s %11s%11s\n", "puntos", "1", "16", "sola", "y copias");
    for (int bits = 8; bits <= 24; bits += 4) {
        const int n = 1 << bits;
        const size_t bytes = n * sizeof(cufftComplex);
        cufftComplex *en_cpu, *entra, *sale;
        cudaMallocHost(&en_cpu, bytes);
        cudaMalloc(&entra, bytes);
        cudaMalloc(&sale, bytes);
        std::vector<cufftComplex> datos(n);
        for (auto &z : datos) z = {entre(generador), entre(generador)};

        cufftHandle plan;
        plan_gpu = tarda([&] { cufftPlan1d(&plan, n, CUFFT_C2C, 1); });
        std::memcpy(en_cpu, datos.data(), bytes);
        cudaMemcpy(entra, en_cpu, bytes, cudaMemcpyHostToDevice);
        const double sola = la_mejor([&] { cufftExecC2C(plan, entra, sale, CUFFT_FORWARD); });
        // region: con-copias
        const double con_copias = la_mejor([&] {
            cudaMemcpyAsync(entra, en_cpu, bytes, cudaMemcpyHostToDevice);
            cufftExecC2C(plan, entra, sale, CUFFT_FORWARD);
            cudaMemcpyAsync(en_cpu, sale, bytes, cudaMemcpyDeviceToHost);
        });
        // endregion
        cudaMemcpy(entra, datos.data(), bytes, cudaMemcpyHostToDevice);
        cufftExecC2C(plan, entra, sale, CUFFT_FORWARD);
        cudaMemcpy(en_cpu, sale, bytes, cudaMemcpyDeviceToHost);

        double cpu[2];
        for (int k = 0; k < 2; k++) {
            fftwf_plan_with_nthreads(k == 0 ? 1 : 16);
            auto *a = static_cast<fftwf_complex *>(fftwf_malloc(bytes));
            auto *b = static_cast<fftwf_complex *>(fftwf_malloc(bytes));
            fftwf_plan suyo;
            plan_cpu = en_la_cpu(
                [&] { suyo = fftwf_plan_dft_1d(n, a, b, FFTW_FORWARD, FFTW_MEASURE); }, 1);
            std::memcpy(a, datos.data(), bytes);
            cpu[k] = en_la_cpu([&] { fftwf_execute(suyo); }, bits < 20 ? 200 : 10);
            double mayor = 0, resta = 0;
            for (int i = 0; i < n; i++) {
                mayor = std::max(mayor, std::hypot(double(b[i][0]), double(b[i][1])));
                resta = std::max(resta, std::hypot(double(b[i][0]) - en_cpu[i].x,
                                                   double(b[i][1]) - en_cpu[i].y));
            }
            distinto = std::max(distinto, resta / mayor);
            fftwf_destroy_plan(suyo);
            fftwf_free(a);
            fftwf_free(b);
        }
        std::printf("%10d %11.4f%11.4f %11.4f%11.4f  ms\n", n, cpu[0], cpu[1], sola,
                    con_copias);
        cufftDestroy(plan);
        cudaFreeHost(en_cpu);
        cudaFree(entra);
        cudaFree(sale);
    }
    std::printf("\nel ultimo plan: %.0f s en FFTW y %.0f ms en cuFFT\n", plan_cpu / 1000,
                plan_gpu);
    std::printf("lo mas que se separan los resultados: %.1e del mayor\n", distinto);

    // region: muchas
    constexpr int CORTA = 256, CUANTAS = 65'536;
    cufftHandle una, todas;
    cufftPlan1d(&una, CORTA, CUFFT_C2C, 1);
    cufftPlan1d(&todas, CORTA, CUFFT_C2C, CUANTAS);
    // endregion
    cufftComplex *z;
    cudaMalloc(&z, size_t(CORTA) * CUANTAS * sizeof *z);
    cudaMemset(z, 0, size_t(CORTA) * CUANTAS * sizeof *z);
    const double de_una_en_una = la_mejor(
        [&] {
            for (int k = 0; k < CUANTAS; k++)
                cufftExecC2C(una, z + k * CORTA, z + k * CORTA, CUFFT_FORWARD);
        },
        3);
    const double de_una_vez = la_mejor([&] { cufftExecC2C(todas, z, z, CUFFT_FORWARD); });
    std::printf("\n%d transformadas de %d puntos\n", CUANTAS, CORTA);
    std::printf("una llamada por cada una %8.1f ms\n", de_una_en_una);
    std::printf("una llamada para todas   %8.1f ms\n", de_una_vez);
}
