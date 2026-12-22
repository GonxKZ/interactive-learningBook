#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

constexpr size_t CABIDA = 1 << 20;
static unsigned char *zona;
static size_t avance = 0;
static size_t maximo = 0;

static void *pedir(size_t n) {
    if (n > CABIDA - avance) return nullptr;
    n = (n + 15) & ~(size_t)15;
    void *p = zona + avance;
    avance += n;
    if (avance > maximo) maximo = avance;
    return p;
}

// region: contar
static int contar_palabras(const char *linea) {
    size_t marca = avance;
    char *copia = pedir(strlen(linea) + 1);
    if (copia == nullptr) return -1;
    strcpy(copia, linea);
    int palabras = 0;
    for (char *p = strtok(copia, " "); p != nullptr; p = strtok(nullptr, " ")) palabras++;
    avance = marca;
    return palabras;
}
// endregion

int main(void) {
    zona = malloc(CABIDA);
    if (zona == nullptr) return 1;
    int total = 0;
    for (int i = 0; i < 5000; i++) total += contar_palabras("lo que muere a la vez vive junto");
    printf("%d palabras, y la arena no ha pasado de %zu bytes\n", total, maximo);
}
