#include "tandas.hpp"
#include <cstdio>
#include <immintrin.h>

// region: cadenas
// En cada cadena, una cuenta espera a la anterior. Entre cadenas no se
// espera nadie.
template <int cadenas>
[[gnu::noipa]] __m256 bucle(const float* datos, int vueltas) {
    __m256 medias[cadenas], por = _mm256_set1_ps(0.999f);
    for (int j = 0; j < cadenas; j++)
        medias[j] = _mm256_loadu_ps(datos + j);
    for (int i = 0; i < vueltas; i++)
#pragma GCC unroll 12
        for (__m256& media : medias)
            media = _mm256_fmadd_ps(media, por, por);
    for (__m256 media : medias) por += media;
    return por;
}
// endregion

int main(int, char* argumentos[]) {
    const bool dos = argumentos[1] != nullptr;
    const int vueltas = 3000;
    std::vector<float> datos(1024);
    std::iota(datos.begin(), datos.end(), 0.0f);

    std::puts(dos ? "cadenas  dos hilos en el mismo núcleo"
                  : "cadenas  empiezan por ciclo");
    auto fila = [&]<int cadenas>() {
        auto hacer = [&](int yo, long) {
            __m256 total = bucle<cadenas>(&datos[yo * 512], vueltas);
            asm volatile("" : : "x"(total));
        };
        double uno = mediana(tandas({0}, hacer));
        if (dos)
            std::printf("%7d %6.2f veces lo de uno\n", cadenas,
                        2 * uno / mediana(tandas({0, 8}, hacer)));
        else
            std::printf("%7d %6.2f\n", cadenas, cadenas * vueltas / uno);
    };
    fila.operator()<1>();
    fila.operator()<2>();
    fila.operator()<4>();
    fila.operator()<6>();
    fila.operator()<8>();
    fila.operator()<12>();
}
