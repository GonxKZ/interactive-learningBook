#define _GNU_SOURCE
#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <unistd.h>

int x = 1;
char grande[1000000];

void mira(const char *que, const void *direccion) {
    uint64_t pagina = (uint64_t)direccion / 4096;
    uint64_t ficha = 0;
    int pagemap = open("/proc/self/pagemap", O_RDONLY);
    pread(pagemap, &ficha, 8, pagina * 8);
    close(pagemap);
    uint64_t en_ram = ficha >> 63, solo_mia = ficha >> 56 & 1;
    uint64_t marco = ficha & ((1ull << 55) - 1);
    printf("%-14s en RAM: %lu  solo mía: %lu  marco: %lu\n", que, en_ram, solo_mia, marco);
}

int main(void) {
    mira("x", &x);
    mira("main", main);
    mira("printf", printf);
    mira("grande, antes", &grande[500000]);
    grande[500000] = 1;
    mira("grande, luego", &grande[500000]);
    return 0;
}
