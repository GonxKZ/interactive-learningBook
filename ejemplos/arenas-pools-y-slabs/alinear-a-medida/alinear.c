#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

constexpr size_t CABIDA = 1 << 16;
static unsigned char *zona;
static size_t avance = 0;

// region: pedir
static void *pedir(size_t n, size_t alineacion) {
    uintptr_t aqui = (uintptr_t)zona + avance;
    size_t relleno = (alineacion - aqui % alineacion) % alineacion;
    size_t quedan = CABIDA - avance;
    if (relleno > quedan || n > quedan - relleno) return nullptr;
    unsigned char *p = zona + avance + relleno;
    avance += relleno + n;
    return p;
}
// endregion

static void llenar(const char *como, size_t alineacion_del_texto, size_t alineacion_del_double) {
    avance = 0;
    for (int i = 0; i < 1000; i++) {
        if (pedir(5, alineacion_del_texto) == nullptr) exit(1);
    }
    double *final = pedir(sizeof *final, alineacion_del_double);
    if (final == nullptr) exit(1);
    printf("%-22s el double empieza en %5td y la arena avanza %5zu bytes\n", como,
           (unsigned char *)final - zona, avance);
}

int main(void) {
    zona = malloc(CABIDA);
    if (zona == nullptr) return 1;
    llenar("cada cosa la suya", alignof(char), alignof(double));
    llenar("todo a 16", 16, 16);
    avance = 0;
    void *linea = pedir(64, 64);
    printf("la zona empieza %zu bytes después de un múltiplo de 64, y la línea, %zu\n",
           (size_t)((uintptr_t)zona % 64), (size_t)((uintptr_t)linea % 64));
    free(zona);
}
