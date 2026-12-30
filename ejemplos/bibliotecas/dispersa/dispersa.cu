// La misma multiplicación, matriz dispersa por vector, con cuSPARSE y con un kernel propio.
#include <cmath>
#include <cstdio>
#include <cusparse.h>
#include <random>
#include <set>
#include <vector>
#include "reloj.h"

// region: csr
// La matriz en CSR: los números, sus columnas y dónde empieza cada fila.
struct Dispersa {
    std::vector<int> empieza{0}, columna;
    std::vector<float> numero;
    void poner(int c, float n) { columna.push_back(c), numero.push_back(n); }
    void cerrar_fila() { empieza.push_back(columna.size()); }
    int filas() const { return empieza.size() - 1; }
};
// endregion

// region: kernel
__global__ void multiplicar(int filas, const int *empieza, const int *columna,
                            const float *numero, const float *x, float *y) {
    const int fila = blockIdx.x * blockDim.x + threadIdx.x;
    if (fila >= filas) return;
    float suma = 0;
    for (int k = empieza[fila]; k < empieza[fila + 1]; k++)
        suma += numero[k] * x[columna[k]];
    y[fila] = suma;
}
// endregion

// Una placa de L × L puntos: cada uno depende de sí mismo y de sus vecinos.
Dispersa placa(int L) {
    Dispersa A;
    for (int i = 0; i < L; i++)
        for (int j = 0; j < L; j++) {
            const int aqui = i * L + j;
            if (i > 0) A.poner(aqui - L, -1);
            if (j > 0) A.poner(aqui - 1, -1);
            A.poner(aqui, 4);
            if (j < L - 1) A.poner(aqui + 1, -1);
            if (i < L - 1) A.poner(aqui + L, -1);
            A.cerrar_fila();
        }
    return A;
}

// Casi todas las filas con cuatro números, y una de cada 64 con 2048.
Dispersa desigual(int filas) {
    Dispersa A;
    std::mt19937 azar(5);
    std::uniform_int_distribution<int> cualquiera(0, filas - 1);
    for (int f = 0; f < filas; f++) {
        const int cuantos = azar() % 64 == 0 ? 2048 : 4;
        for (int k = 0; k < cuantos; k++) A.poner(cualquiera(azar), 1.0f / (1 + k % 7));
        A.cerrar_fila();
    }
    return A;
}

// Un millón de filas de cuatro números, y en medio una de cuatro millones.
Dispersa una_larga() {
    constexpr int FILAS = 1 << 20;
    Dispersa A;
    for (int f = 0; f < FILAS; f++) {
        const int cuantos = f == FILAS / 2 ? 1 << 22 : 4;
        for (int k = 0; k < cuantos; k++) A.poner((f * 7ll + k * 13ll) % FILAS, 1.0f / (1 + k % 7));
        A.cerrar_fila();
    }
    return A;
}

template <class T> T *subir(const std::vector<T> &v) {
    T *en_la_gpu;
    cudaMalloc(&en_la_gpu, v.size() * sizeof(T));
    cudaMemcpy(en_la_gpu, v.data(), v.size() * sizeof(T), cudaMemcpyHostToDevice);
    return en_la_gpu;
}

void medir(const char *nombre, const Dispersa &A) {
    const int filas = A.filas(), numeros = A.columna.size();
    std::vector<float> x(filas);
    for (int i = 0; i < filas; i++) x[i] = (i * 37ll % 101) / 101.0f;
    int *empieza = subir(A.empieza), *columna = subir(A.columna);
    float *numero = subir(A.numero), *dx = subir(x), *dy = subir(x), *mio = subir(x);

    // region: cusparse
    cusparseHandle_t manejador;
    cusparseSpMatDescr_t matriz;
    cusparseDnVecDescr_t entra, sale;
    cusparseCreate(&manejador);
    cusparseCreateCsr(&matriz, filas, filas, numeros, empieza, columna,
                      numero, CUSPARSE_INDEX_32I, CUSPARSE_INDEX_32I,
                      CUSPARSE_INDEX_BASE_ZERO, CUDA_R_32F);
    cusparseCreateDnVec(&entra, filas, dx, CUDA_R_32F);
    cusparseCreateDnVec(&sale, filas, dy, CUDA_R_32F);

    const float uno = 1, cero = 0;  // sale = 1 · matriz · entra + 0 · sale
    auto lanzar = [&](cusparseSpMVAlg_t manera, void *borrador) {
        cusparseSpMV(manejador, CUSPARSE_OPERATION_NON_TRANSPOSE, &uno,
                     matriz, entra, &cero, sale, CUDA_R_32F, manera, borrador);
    };
    // endregion
    auto borrador_para = [&](cusparseSpMVAlg_t manera) {
        size_t bytes;
        void *borrador;
        cusparseSpMV_bufferSize(manejador, CUSPARSE_OPERATION_NON_TRANSPOSE, &uno, matriz,
                                entra, &cero, sale, CUDA_R_32F, manera, &bytes);
        cudaMalloc(&borrador, bytes);
        return borrador;
    };
    std::vector<float> y(filas), z(filas);
    auto distintas = [&](cusparseSpMVAlg_t manera, void *borrador) {
        std::set<std::vector<float>> salidas;
        for (int v = 0; v < 20; v++) {
            lanzar(manera, borrador);
            cudaMemcpy(y.data(), dy, filas * sizeof(float), cudaMemcpyDeviceToHost);
            salidas.insert(y);
        }
        return salidas.size();
    };
    constexpr auto UNA = CUSPARSE_SPMV_CSR_ALG1, OTRA = CUSPARSE_SPMV_CSR_ALG2;
    void *borrador = borrador_para(UNA), *otro_borrador = borrador_para(OTRA);
    const double suyo = la_mejor([&] { lanzar(UNA, borrador); }, 30);
    const double repetible = la_mejor([&] { lanzar(OTRA, otro_borrador); }, 30);
    const size_t de_una = distintas(UNA, borrador), de_otra = distintas(OTRA, otro_borrador);
    const double propio = la_mejor(
        [&] {
            multiplicar<<<(filas + 255) / 256, 256>>>(filas, empieza, columna, numero, dx, mio);
        },
        30);
    cudaMemcpy(z.data(), mio, filas * sizeof(float), cudaMemcpyDeviceToHost);
    double resta = 0, mayor = 0;
    for (int i = 0; i < filas; i++) {
        resta = std::max(resta, double(std::fabs(y[i] - z[i])));
        mayor = std::max(mayor, double(std::fabs(y[i])));
    }
    const double mib = (8.0 * numeros + 4.0 * (filas + 1)) / (1 << 20);
    std::printf("%s: %d filas y %d numeros\n", nombre, filas, numeros);
    std::printf("  en CSR %.0f MiB, con todos sus ceros %.1f TiB\n", mib,
                4.0 * filas * filas / std::pow(2.0, 40));
    std::printf("  %-24s %9s %26s\n", "", "ms", "resultados en 20 veces");
    std::printf("  %-24s %9.2f\n", "el kernel propio", propio);
    std::printf("  %-24s %9.2f %26zu\n", "cuSPARSE, ALG1", suyo, de_una);
    std::printf("  %-24s %9.2f %26zu\n", "cuSPARSE, ALG2", repetible, de_otra);
    std::printf("  se separan, como mucho, %.0e del mayor\n\n", resta / mayor);
    for (void *p : {(void *)empieza, (void *)columna, (void *)numero, (void *)dx, (void *)dy,
                    (void *)mio, borrador, otro_borrador})
        cudaFree(p);
}

int main() {
    medir("la placa", placa(2048));
    medir("filas desiguales", desigual(1 << 21));
    medir("una fila de cuatro millones", una_larga());
}
