#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>

/* Lo que un programa de L necesita tener alrededor. */
int64_t l_presupuesto = 1'000'000;

[[noreturn]] void l_no_cabe(void) {
    puts("desbordamiento");
    exit(1);
}
[[noreturn]] void l_agotado(void) {
    puts("presupuesto agotado");
    exit(1);
}

int64_t suma_cuadrados(int64_t hasta);

int main(int argc, char **argv) {
    for (int i = 1; i < argc; i++)
        printf("%" PRId64 "\n", suma_cuadrados(strtoll(argv[i], nullptr, 10)));
}
