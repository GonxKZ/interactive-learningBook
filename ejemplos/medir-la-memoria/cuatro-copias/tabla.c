#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

// #region disponible
static long disponible() {
    long kb = 0;
    char linea[128];
    FILE *info = fopen("/proc/meminfo", "r");
    if (info == nullptr) return 0;
    while (fgets(linea, sizeof linea, info) != nullptr)
        if (sscanf(linea, "MemAvailable: %ld", &kb) == 1) break;
    fclose(info);
    return kb;
}
// #endregion disponible

// #region copias
enum { MIB = 1024 * 1024 };

int main() {
    long antes = disponible();
    char *tabla = mmap(nullptr, 100 * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (tabla == MAP_FAILED) return 1;
    memset(tabla, 7, 100 * MIB);

    for (int i = 0; i < 3; i++)
        if (fork() == 0) {
            sleep(1);
            return 0;
        }
    long gastado = antes - disponible();

    if (system("ps -C tabla -o pid,rss,comm") != 0) return 1;
    printf("Hay %ld MiB menos disponibles que al empezar\n", gastado / 1024);
    while (wait(nullptr) > 0);
}
// #endregion copias
