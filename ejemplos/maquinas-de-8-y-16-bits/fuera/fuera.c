#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef int32_t fijo;

static fijo por(fijo a, fijo b) {
    return (fijo)(((int64_t)a * b) >> 16);
}

static fijo entre(fijo a, fijo b) {
    return (fijo)((int64_t)a * 65536 / b);
}

static fijo de(double x) { return (fijo)(x * 65536); }
static double en_decimal(fijo x) { return x / 65536.0; }

int main(int argc, char *argv[]) {
    // region: cuentas
    printf("150 * 150 = %.3f\n", en_decimal(por(de(150), de(150))));
    printf("200 * 200 = %.3f\n", en_decimal(por(de(200), de(200))));

    double z = argc > 1 ? atof(argv[1]) : 0.5;
    printf("z = %g se guarda como %d\n", z, de(z));
    printf("100 / z = %.3f\n", en_decimal(entre(de(100), de(z))));
    // endregion
}
