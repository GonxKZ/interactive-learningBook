#include <stddef.h>

extern size_t cuantos;
extern unsigned char datos[];

unsigned char leer(size_t x) {
    if (x < cuantos)
        return datos[x];
    return 0;
}
