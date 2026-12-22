#include <limits.h>
#include <stddef.h>
#include <stdio.h>

int hay_siguiente(int n);
int cabe(char *bufer, char *fin, size_t largo);

int main(void) {
    char bufer[16];
    size_t enorme = (size_t)-8;
    printf("¿hay siguiente a INT_MAX? %d\n", hay_siguiente(INT_MAX));
    printf("¿caben %zu bytes en 16? %d\n", enorme, cabe(bufer, bufer + 16, enorme));
}
