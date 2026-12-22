#include <stdio.h>
#include <stdlib.h>

int global;

// Escribe la dirección en cuatro grupos de tres cifras hexadecimales.
static void escribir(const char *nombre, const void *donde) {
    unsigned long d = (unsigned long)donde;
    printf("%-7s%03lx %03lx ", nombre, d >> 36, d >> 24 & 0xfff);
    printf("%03lx %03lx\n", d >> 12 & 0xfff, d & 0xfff);
}

int main(void) {
    int local;
    escribir("main", (void *)main);
    escribir("global", &global);
    escribir("16 B", malloc(16));
    escribir("1 MiB", malloc(1024 * 1024));
    escribir("printf", (void *)printf);
    escribir("local", &local);
}
