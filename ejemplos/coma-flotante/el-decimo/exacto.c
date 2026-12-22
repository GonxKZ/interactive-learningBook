#include <stdint.h>
#include <stdio.h>
#include <string.h>

void escribir(const char *nombre, double x) {
    uint64_t bits;
    memcpy(&bits, &x, sizeof bits);
    printf("%-9s %016lx %.55f\n", nombre, bits, x);
}

int main(void) {
    escribir("0.1", 0.1);
    escribir("0.1f", 0.1f);
    escribir("0.2", 0.2);
    escribir("0.1 + 0.2", 0.1 + 0.2);
    escribir("0.3", 0.3);
}
