#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { LINEAS = 1 << 16 };
struct linea { unsigned siguiente; char resto[60]; };
static struct linea lineas[LINEAS];

[[gnu::noinline]] unsigned sigue(int cuantas) {
    unsigned aqui = 0;
    for (int i = 0; i < cuantas; i += 1) aqui = lineas[aqui].siguiente;
    return aqui;
}

int main(int, char **palabra) {
    int paso = atoi(palabra[1]); // 0: al azar. 2: pares y luego impares
    static unsigned orden[LINEAS];
    for (unsigned i = 0; i < LINEAS; i += 1)
        orden[i] = paso == 2 ? 2 * i % LINEAS + 2 * i / LINEAS
                             : i * (paso ? paso : 1) % LINEAS;
    if (paso == 0)
        for (int i = LINEAS - 1; i > 0; i -= 1) {
            int j = rand() % (i + 1);
            unsigned otra = orden[i];
            orden[i] = orden[j], orden[j] = otra;
        }
    for (int i = 0; i < LINEAS; i += 1)
        lineas[orden[i]].siguiente = orden[(i + 1) % LINEAS];
    fprintf(stderr, "%u\n", sigue(LINEAS));
}
