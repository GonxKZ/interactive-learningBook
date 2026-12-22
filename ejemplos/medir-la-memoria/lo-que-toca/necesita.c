#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

enum { MIB = 1024 * 1024, PAGINA = 4096 };

// region: mirar
static void mirar(const char *cuando) {
    long rss = 0, tocada = 0;
    char linea[256];
    FILE *cuenta = fopen("/proc/self/smaps_rollup", "r");
    if (cuenta == nullptr) return;
    while (fgets(linea, sizeof linea, cuenta) != nullptr) {
        sscanf(linea, "Rss: %ld", &rss);
        sscanf(linea, "Referenced: %ld", &tocada);
    }
    fclose(cuenta);
    printf("%-28s residente %6ld kB   tocada %6ld kB\n", cuando, rss, tocada);
}
// endregion: mirar

// region: olvidar
static void olvidar() {
    FILE *orden = fopen("/proc/self/clear_refs", "w");
    if (orden == nullptr) return;
    fputs("1", orden);
    fclose(orden);
}
// endregion: olvidar

// region: usar
int main() {
    char *datos = mmap(nullptr, 200 * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (datos == MAP_FAILED) return 1;
    memset(datos, 1, 200 * MIB);
    mirar("tras escribir 200 MiB");

    olvidar();
    mirar("tras borrar los bits");

    long suma = 0;
    for (int i = 0; i < 20 * MIB; i += PAGINA) suma += datos[i];
    mirar("tras leer 20 MiB");
    return suma == 20 * MIB / PAGINA ? 0 : 1;
}
// endregion: usar
