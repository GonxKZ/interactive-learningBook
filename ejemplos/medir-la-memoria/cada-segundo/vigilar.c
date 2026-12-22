#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

// region: olvidar
static bool olvidar(int pid) {
    char ruta[64];
    snprintf(ruta, sizeof ruta, "/proc/%d/clear_refs", pid);
    FILE *orden = fopen(ruta, "w");
    if (orden == nullptr) return false;
    fputs("1", orden);
    return fclose(orden) == 0;
}
// endregion: olvidar

// region: tocada
static long tocada(int pid) {
    char ruta[64], linea[256];
    long kb = -1;
    snprintf(ruta, sizeof ruta, "/proc/%d/smaps_rollup", pid);
    FILE *cuenta = fopen(ruta, "r");
    if (cuenta == nullptr) return -1;
    while (fgets(linea, sizeof linea, cuenta) != nullptr)
        if (sscanf(linea, "Referenced: %ld", &kb) == 1) break;
    fclose(cuenta);
    return kb;
}
// endregion: tocada

// region: vigilar
int main(int argc, char *argv[]) {
    if (argc != 2) return 1;
    int pid = atoi(argv[1]);

    for (int s = 1; olvidar(pid); s++) {
        sleep(1);
        long kb = tocada(pid);
        if (kb < 0) break;
        printf("segundo %d: %4ld MiB\n", s, kb / 1024);
    }
}
// endregion: vigilar
