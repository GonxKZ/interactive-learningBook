#include <malloc.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

// Hace lo que dicen sus argumentos y cuenta, después de cada cosa, cómo está el montón de glibc.
//   a=60000  pide 60 000 bytes, los escribe y los llama `a`
//   -a       los libera
//   trim     llama a malloc_trim(0)
//   azar 7   hace cuarenta cosas al azar, con la semilla 7
//   olas 7   pide y libera por tandas, para que la caché se llene
// Nada de lo que hay aquí pide memoria por su cuenta. Todo se cuenta desde el principio del montón.

static char *base;

// Cuántas páginas del montón tienen memoria detrás.
static int presentes(void) {
    static unsigned char esta[1 << 16];
    size_t mide = (size_t)((char *)sbrk(0) - base);
    int cuantas = 0;
    if (mide == 0 || mincore(base, mide, esta) != 0) return 0;
    for (size_t i = 0; i < mide / 4096; i++) cuantas += esta[i] & 1;
    return cuantas;
}

static char *bloques[26];

static void hacer(const char *que) {
    long donde = -1;
    if (strcmp(que, "trim") == 0) {
        malloc_trim(0);
    } else if (que[0] == '-') {
        free(bloques[que[1] - 'a']);
        bloques[que[1] - 'a'] = nullptr;
    } else {
        size_t bytes = strtoul(que + 2, nullptr, 10);
        char *p = malloc(bytes);
        if (p == nullptr) exit(1);
        memset(p, 1, bytes);
        bloques[que[0] - 'a'] = p;
        donde = p >= base && p < (char *)sbrk(0) ? p - base : -2;
    }
    dprintf(2, "%-10s %8ld %8ld %4d\n", que, donde, (long)((char *)sbrk(0) - base), presentes());
}

// Los tamaños que se piden al azar: dos que pasan por la caché y tres que no.
static const long TAMANOS[] = {24, 1000, 5000, 60000, 200000};

// Cuatro tandas de 26. Las impares piden y las pares liberan, menos una de cada ocho veces. Tres de cada cuatro
// peticiones son del mismo tamaño, y así se liberan más de los dieciséis bloques que caben en la caché.
static void olas(unsigned semilla) {
    static const long REPETIDOS[] = {24, 1000, 1032}, OTROS[] = {40, 24, 1000, 1500, 5000, 60000};
    srandom(semilla);
    for (int i = 0; i < 104; i++) {
        bool pide = (i / 26 % 2 == 0) != (random() % 8 == 0);
        int letra = (int)(random() % 26), miradas = 0;
        while (miradas < 26 && (bloques[letra] == nullptr) != pide) letra = (letra + 1) % 26, miradas++;
        if (miradas == 26) continue;
        long bytes = random() % 4 == 0 ? OTROS[random() % 6] : REPETIDOS[semilla % 3];
        char que[16];
        if (pide) snprintf(que, sizeof que, "%c=%ld", 'a' + letra, bytes);
        else snprintf(que, sizeof que, "-%c", 'a' + letra);
        hacer(que);
    }
}

int main(int argc, char **argv) {
    base = sbrk(0);
    if (argc == 3 && strcmp(argv[1], "olas") == 0) {
        olas((unsigned)atoi(argv[2]));
        return 0;
    }
    if (argc == 3 && strcmp(argv[1], "azar") == 0) {
        srandom((unsigned)atoi(argv[2]));
        for (int i = 0; i < 40; i++) {
            char que[16];
            int letra = (int)(random() % 9);
            if (random() % 16 == 0) snprintf(que, sizeof que, "trim");
            else if (bloques[letra] != nullptr) snprintf(que, sizeof que, "-%c", 'a' + letra);
            else snprintf(que, sizeof que, "%c=%ld", 'a' + letra, TAMANOS[random() % 5]);
            hacer(que);
        }
        return 0;
    }
    for (int i = 1; i < argc; i++) hacer(argv[i]);
}
