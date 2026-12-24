#include "tandas.hpp"
#include <cstdio>
#include <immintrin.h>

// region: tres-bucles
// Cada multiplicación espera a la anterior.
[[gnu::noipa]] void en_cadena() {
    for (int i = 0; i < 6000; i++)
        asm volatile("imul %%rax, %%rax" ::: "rax");
}

// Doce cadenas a la vez, que llenan las unidades de cálculo.
[[gnu::noipa]] __m256 a_tope(const float* datos) {
    __m256 medias[12], por = _mm256_set1_ps(0.999f);
    for (int j = 0; j < 12; j++) medias[j] = _mm256_loadu_ps(datos + j);
    for (int i = 0; i < 3000; i++)
#pragma GCC unroll 12
        for (__m256& media : medias)
            media = _mm256_fmadd_ps(media, por, por);
    for (__m256 media : medias) por += media;
    return por;
}

// Suma datos que están en la DRAM.
[[gnu::noipa]] __m256 leer(const float* datos, long cuantos) {
    __m256 medias[8] = {}, total = {};
    for (long i = 0; i < cuantos; i += 64)
#pragma GCC unroll 8
        for (int j = 0; j < 8; j++)
            medias[j] += _mm256_loadu_ps(datos + i + j * 8);
    for (__m256 media : medias) total += media;
    return total;
}
// endregion

int main() {
    // Cada hilo tiene 64 MiB suyos y los recorre por trozos.
    const long suyos = 1 << 24, trozo = 1 << 16;
    std::vector<float> datos(4 * suyos);
    std::iota(datos.begin(), datos.end(), 0.0f);
    auto ritmo = [&](const std::vector<int>& donde, int bucle) {
        auto tardan = tandas(donde, [&](int yo, long tanda) {
            const float* mios = &datos[yo * suyos];
            __m256 total = {};
            if (bucle == 0) en_cadena();
            if (bucle == 1) total = a_tope(mios);
            if (bucle == 2) total = leer(mios + tanda * trozo % suyos, trozo);
            asm volatile("" : : "x"(total));
        });
        return donde.size() / mediana(tardan);
    };

    double uno[3];
    for (int bucle = 0; bucle < 3; bucle++) uno[bucle] = ritmo({0}, bucle);
    std::printf("%26s %9s %7s %6s\n", "", "en cadena", "a tope", "leer");
    auto fila = [&](const char* titulo, const std::vector<int>& donde) {
        std::printf("%-26s", titulo);
        for (int bucle = 0; bucle < 3; bucle++)
            std::printf(" %*.2f", bucle == 0 ? 8 : 6,
                        ritmo(donde, bucle) / uno[bucle]);
        std::puts("");
    };
    // El 0 y el 8 son las dos mitades del mismo núcleo.
    fila("2 hilos en un solo núcleo", {0, 8});
    fila("2 hilos en dos núcleos", {0, 1});
    fila("4 hilos en cuatro núcleos", {0, 1, 2, 3});
}
