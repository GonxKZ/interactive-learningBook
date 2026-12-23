#include <print>

#include "cola-con-cerrojo.h"
#include "equipo.h"

// region: hermanas
long cuenta(long hasta) {
    long suma = 0;
    for (long k = 1; k <= hasta; ++k) {
        suma += k % 3 == 0;
        asm volatile("" : "+r"(suma));
    }
    return suma;
}

int main() {
    Equipo<ColaConCerrojo> equipo(4);
    long total = 0;
    equipo.las_dos([&] { total += cuenta(30'000); },
                   [&] { total += cuenta(300); });
    std::println("{}", total);
}
// endregion
