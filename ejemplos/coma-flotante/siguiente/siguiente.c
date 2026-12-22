#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

double siguiente(double x) {
    uint64_t bits;
    memcpy(&bits, &x, sizeof bits);
    bits = bits + 1;
    memcpy(&x, &bits, sizeof x);
    return x;
}

int main(void) {
    double casos[] = {0.0, 0.1, 1.0, 1024.0, 1.7976931348623157e308};
    for (int i = 0; i < 5; i++) {
        double mio = siguiente(casos[i]);
        double suyo = nextafter(casos[i], INFINITY);
        printf("%.17g -> %.17g %s\n", casos[i], mio, mio == suyo ? "coincide" : "NO coincide");
    }
}
