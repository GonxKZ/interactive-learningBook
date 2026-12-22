#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>

enum { MIB = 1024 * 1024 };

// Tres fases de tres segundos. Cada una da vueltas a un trozo distinto de grande.
int main() {
    char *datos = mmap(nullptr, 128 * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (datos == MAP_FAILED) return 1;
    memset(datos, 1, 128 * MIB);

    int fases[] = {64, 4, 32};
    for (int f = 0; f < 3; f++)
        for (time_t fin = time(nullptr) + 3; time(nullptr) < fin;) memset(datos, f, fases[f] * MIB);
}
