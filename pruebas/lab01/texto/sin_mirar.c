/*
 * El lector de UTF-8 que mucha gente escribe la primera vez: cuenta los unos del primer byte, junta los bits
 * que vengan detrás y no comprueba nada. Es el que ejecuta la mesa `texto` cuando se le pide leer sin mirar.
 *
 * Lee de la entrada una línea por caso, con los bytes en hexadecimal, y escribe los puntos que saca. Aquí el
 * búfer lleva unos ceros detrás para que pasarse del final no sea comprobar la suerte: se escribe
 * `!desde-hasta` y se acaba el caso. En un programa de verdad esos bytes serían de otra variable.
 */
#include <stdint.h>
#include <stdio.h>
#include <string.h>

static size_t leer_sin_mirar(const unsigned char *b, uint32_t *punto) {
    if (b[0] < 0xC0) {
        *punto = b[0];
        return 1;
    }
    if (b[0] < 0xE0) {
        *punto = (b[0] & 0x1Fu) << 6 | (b[1] & 0x3Fu);
        return 2;
    }
    if (b[0] < 0xF0) {
        *punto = (b[0] & 0x0Fu) << 12 | (b[1] & 0x3Fu) << 6 | (b[2] & 0x3Fu);
        return 3;
    }
    *punto = (b[0] & 0x07u) << 18 | (b[1] & 0x3Fu) << 12 | (b[2] & 0x3Fu) << 6 | (b[3] & 0x3Fu);
    return 4;
}

int main(void) {
    char linea[512];
    while (fgets(linea, sizeof linea, stdin) != nullptr) {
        unsigned char bytes[sizeof linea] = {0};
        size_t cuantos = 0;
        unsigned byte = 0;
        for (const char *p = linea; sscanf(p, "%2x", &byte) == 1; p += 2) bytes[cuantos++] = (unsigned char)byte;
        for (size_t i = 0; i < cuantos;) {
            uint32_t punto = 0;
            size_t avanza = leer_sin_mirar(bytes + i, &punto);
            if (i > 0) putchar(' ');
            if (i + avanza > cuantos) {
                printf("!%zu-%zu", i, cuantos);
                break;
            }
            printf("%x", punto);
            i += avanza;
        }
        putchar('\n');
    }
}
