#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

enum { MIB = 1024 * 1024 };

// region: leer
static long campo(const char *archivo, const char *formato) {
    long total = 0, valor;
    char linea[256];
    FILE *cuenta = fopen(archivo, "r");
    if (cuenta == nullptr) return -1;
    while (fgets(linea, sizeof linea, cuenta) != nullptr)
        if (sscanf(linea, formato, &valor) == 1) total += valor;
    fclose(cuenta);
    return total;
}
// endregion: leer

// region: fila
static void fila(int vivos) {
    const char *mios = "/proc/self/smaps_rollup";
    long unica = campo(mios, "Private_Clean: %ld") + campo(mios, "Private_Dirty: %ld");
    printf("%6d %11ld %13ld %8ld %12ld\n", vivos, campo(mios, "Rss: %ld"), campo(mios, "Pss: %ld"),
           unica, campo(getenv("CUENTA"), "%ld") / 1024);
}
// endregion: fila

// region: matar
int main() {
    char *tabla = mmap(nullptr, 100 * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (tabla == MAP_FAILED || getenv("CUENTA") == nullptr) return 1;
    memset(tabla, 7, 100 * MIB);

    pid_t hijos[3];
    for (int i = 0; i < 3; i++)
        if ((hijos[i] = fork()) == 0) {
            pause();
            return 0;
        }

    printf("copias   residente  proporcional    única  todo el grupo (kB)\n");
    fila(4);
    for (int i = 0; i < 3; i++) {
        kill(hijos[i], SIGTERM);
        waitpid(hijos[i], nullptr, 0);
        fila(3 - i);
    }
}
// endregion: matar
