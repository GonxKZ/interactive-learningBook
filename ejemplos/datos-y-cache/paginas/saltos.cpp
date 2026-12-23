#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <print>
#include <string_view>
#include <sys/mman.h>

constexpr std::size_t N = 1 << 20, MiB = 1 << 20;

// Cuántos MiB de este programa están en páginas de 2 MiB.
long en_paginas_enormes() {
    long kB = 0;
    char linea[256];
    std::FILE *resumen = std::fopen("/proc/self/smaps_rollup", "r");
    while (resumen && std::fgets(linea, sizeof linea, resumen))
        if (std::sscanf(linea, "AnonHugePages: %ld", &kB) == 1) break;
    if (resumen) std::fclose(resumen);
    return kB / 1024;
}

// region: saltos
// Coge partículas al azar y suma sus cuatro campos.
[[gnu::noinline]] float coge(const float *datos, std::size_t entre_campos,
                             std::size_t entre_particulas, int veces) {
    std::uint32_t azar = 1;
    float total = 0;
    for (int vez = 0; vez < veces; vez += 1) {
        azar = azar * 1'664'525u + 1'013'904'223u;
        const float *p = datos + (azar >> 12) * entre_particulas;
        for (int campo = 0; campo < 4; campo += 1)
            total += p[campo * entre_campos];
    }
    return total;
}
// endregion

int main(int, char **palabra) {
    bool columnas = std::string_view(palabra[1]) == "columnas";
    bool enormes = std::string_view(palabra[2]) == "enormes";
    // region: pedir
    void *sitio = std::aligned_alloc(2 * MiB, 16 * MiB);
    madvise(sitio, 16 * MiB, enormes ? MADV_HUGEPAGE : MADV_NOHUGEPAGE);
    // endregion
    auto *datos = static_cast<float *>(sitio);
    for (std::size_t i = 0; i < 4 * N; i += 1) datos[i] = 1;
    float total = columnas ? coge(datos, N, 1, 100'000)
                           : coge(datos, 1, 4, 100'000);
    std::println("suma {}, y {} MiB en páginas enormes", total,
                 en_paginas_enormes());
}
