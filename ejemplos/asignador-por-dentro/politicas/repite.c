#include "asignador.h"
#include <malloc.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

static const char *const NOMBRES[CUANTAS] = {
    "primer ajuste            ", "primero por dirección    ", "siguiente ajuste         ",
    "mejor ajuste             ", "peor ajuste              ",
};

struct suceso { uint32_t objeto, bytes; }; // con 0 bytes, se libera

static struct suceso *traza;
static size_t sucesos, objetos;

// Lee la traza y cambia cada dirección por un número de objeto, porque las direcciones se repiten.
static void leer(const char *nombre) {
    FILE *f = fopen(nombre, "rb");
    if (f == nullptr) exit(1);
    fseek(f, 0, SEEK_END);
    size_t registros = (size_t)ftell(f) / 16, cabe = 1;
    rewind(f);
    uint64_t (*r)[2] = malloc(registros * sizeof *r);
    if (fread(r, sizeof *r, registros, f) != registros) exit(1);
    fclose(f);
    while (cabe < 4 * registros) cabe *= 2;
    uint64_t *clave = calloc(cabe, sizeof *clave);
    uint32_t *objeto = calloc(cabe, sizeof *objeto);
    traza = malloc(registros * sizeof *traza);
    for (size_t i = 0; i < registros; i++) {
        size_t h = (r[i][0] * 0x9E3779B97F4A7C15u) >> 20 & (cabe - 1);
        while (clave[h] != 0 && clave[h] != r[i][0]) h = (h + 1) & (cabe - 1);
        clave[h] = r[i][0];
        if (r[i][1] != 0) objeto[h] = (uint32_t)++objetos;
        else if (objeto[h] == 0) continue; // se pidió antes de empezar a apuntar
        traza[sucesos++] = (struct suceso){objeto[h], (uint32_t)r[i][1]};
        if (r[i][1] == 0) objeto[h] = 0;
    }
    free(r);
    free(clave);
    free(objeto);
}

// region: barajar
// Se pide y se libera en los mismos momentos y con los mismos tamaños. Cambia quién mide qué y quién muere.
static void barajar(void) {
    uint32_t *mide = malloc(objetos * sizeof *mide), *vivos = malloc(objetos * sizeof *vivos);
    size_t n = 0, cuantos_vivos = 0, nacidos = 0;
    for (size_t i = 0; i < sucesos; i++)
        if (traza[i].bytes != 0) mide[n++] = traza[i].bytes;
    for (; n > 1; n--) {
        size_t otro = (size_t)random() % n;
        uint32_t guardado = mide[n - 1];
        mide[n - 1] = mide[otro];
        mide[otro] = guardado;
    }
    for (size_t i = 0; i < sucesos; i++) {
        if (traza[i].bytes != 0) {
            traza[i] = (struct suceso){(uint32_t)nacidos + 1, mide[nacidos]};
            vivos[cuantos_vivos++] = (uint32_t)++nacidos;
        } else {
            size_t cual = (size_t)random() % cuantos_vivos;
            traza[i].objeto = vivos[cual];
            vivos[cual] = vivos[--cuantos_vivos];
        }
    }
    free(mide);
    free(vivos);
}
// endregion

// Lo que mide un bloque, con su etiqueta. Es lo mismo en nuestro asignador y en el de glibc.
static size_t bloque_para(size_t bytes) {
    size_t mide = (bytes + 8 + 15) & ~(size_t)15;
    return mide < 32 ? 32 : mide;
}

static void informar(const char *nombre, size_t cima, size_t hacia_falta) {
    printf("%s %6zu kB  %5.1f %% de más", nombre, cima / 1000,
           100.0 * ((double)cima / (double)hacia_falta - 1));
}

int main(int argc, char **argv) {
    if (argc < 2) return 1;
    leer(argv[1]);
    if (argc > 2) barajar();
    char **p = calloc(objetos + 1, sizeof *p);
    uint32_t *mide = calloc(objetos + 1, sizeof *mide);

    size_t vivos = 0, hacia_falta = 0;
    for (size_t i = 0; i < sucesos; i++) {
        struct suceso s = traza[i];
        if (s.bytes != 0) vivos += bloque_para(mide[s.objeto] = s.bytes);
        else vivos -= bloque_para(mide[s.objeto]);
        if (vivos > hacia_falta) hacia_falta = vivos;
    }
    printf("%zu peticiones. En el peor momento hacían falta %zu kB\n", objetos, hacia_falta / 1000);

    // region: medir
    for (enum politica cual = PRIMERO; cual < CUANTAS; cual++) {
        iniciar((size_t)1 << 30, cual);
        char *base = nullptr;
        size_t cima = 0;
        for (size_t i = 0; i < sucesos; i++) {
            struct suceso s = traza[i];
            if (s.bytes == 0) {
                liberar(p[s.objeto]);
                continue;
            }
            p[s.objeto] = pedir(s.bytes);
            if (base == nullptr) base = p[s.objeto];
            size_t fin = (size_t)(p[s.objeto] - base) + bloque_para(s.bytes);
            if (fin > cima) cima = fin;
        }
        informar(NOMBRES[cual], cima, hacia_falta);
        printf("  %6.1f huecos mirados\n", (double)mirados / (double)objetos);
    }
    // endregion

    // Y el malloc de glibc, sirviéndolo todo del montón para poder comparar.
    mallopt(M_MMAP_THRESHOLD, 1 << 30);
    char *abajo = malloc(24);
    size_t cima = 0;
    for (size_t i = 0; i < sucesos; i++) {
        struct suceso s = traza[i];
        if (s.bytes == 0) {
            free(p[s.objeto]);
            continue;
        }
        p[s.objeto] = malloc(s.bytes);
        size_t fin = (size_t)(p[s.objeto] - abajo) + bloque_para(s.bytes);
        if (p[s.objeto] > abajo && fin > cima) cima = fin;
    }
    informar("glibc                    ", cima, hacia_falta);
    printf("\n");
}
