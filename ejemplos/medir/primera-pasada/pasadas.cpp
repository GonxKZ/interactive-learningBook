#include "medir.hpp"
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <sys/resource.h>

long fallos() {
    rusage gasto;
    getrusage(RUSAGE_SELF, &gasto);
    return gasto.ru_minflt;
}

// region: pasadas
constexpr long BYTES = 16 << 20;

int main() {
    fijar();
    auto* datos = static_cast<unsigned char*>(std::malloc(BYTES));
    std::puts("pasada    fallos  ciclos por linea");
    for (int pasada = 1; pasada <= 6; pasada++) {
        long fallos_antes = fallos();
        std::uint64_t antes = ciclos();
        for (long i = 0; i < BYTES; i += 64) datos[i] = pasada;
        std::uint64_t tarda = ciclos() - antes;
        usar(datos);
        std::printf("%6d %9ld %17.1f\n", pasada, fallos() - fallos_antes,
                    double(tarda) / (BYTES / 64));
    }
    std::free(datos);
}
// endregion
