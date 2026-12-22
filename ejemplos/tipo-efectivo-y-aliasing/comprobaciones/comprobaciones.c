#include <stddef.h>

struct canal {
    int numero;
};

int hay_siguiente(int n) {
    return n + 1 > n;
}

int abrir(struct canal *c) {
    int numero = c->numero;
    if (!c)
        return -1;
    return numero;
}

int cabe(char *bufer, char *fin, size_t largo) {
    if (bufer + largo < bufer)
        return 0;
    return bufer + largo <= fin;
}
