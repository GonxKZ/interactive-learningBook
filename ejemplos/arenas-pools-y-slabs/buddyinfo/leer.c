#include <stdio.h>

int main(void) {
    FILE *f = fopen("/proc/buddyinfo", "r");
    if (f == nullptr) return 1;
    int nodo;
    char zona[16];
    while (fscanf(f, "Node %d, zone %15s", &nodo, zona) == 2) {
        long huecos, paginas = 0, en_grandes = 0;
        for (int orden = 0; fscanf(f, "%ld", &huecos) == 1; orden++) {
            paginas += huecos << orden;
            if (orden >= 9) en_grandes += huecos << orden;
        }
        printf("%-7s %8ld páginas libres, %6ld MiB; en huecos de 2 MiB o más, %5ld MiB\n",
               zona, paginas, paginas * 4 / 1024, en_grandes * 4 / 1024);
    }
    fclose(f);
}
