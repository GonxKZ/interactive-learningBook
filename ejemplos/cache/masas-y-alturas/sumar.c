// Dos arrays seguidos, recorridos a la vez.
#include <stdio.h>

// region: sumar
#define PARTICULAS 8192

static struct {
    float masa[PARTICULAS];
    float altura[PARTICULAS];
} nube;

__attribute__((noinline)) float sumar(void) {
    float suma = 0;
    for (int i = 0; i < PARTICULAS; i++)
        suma += nube.masa[i] * nube.altura[i];
    return suma;
}
// endregion

int main(void) {
    for (int i = 0; i < PARTICULAS; i++) {
        nube.masa[i] = 1;
        nube.altura[i] = 2;
    }
    printf("suma %.0f\n", sumar());
}
