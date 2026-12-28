#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

enum { GRANO = 16, BLOQUE = 48 };
static unsigned char etiqueta_de[BLOQUE / GRANO];   // una etiqueta por cada 16 bytes
static char *principio;

static char *etiquetar(unsigned char etiqueta) {
    for (int i = 0; i < BLOQUE / GRANO; i++)
        etiqueta_de[i] = etiqueta;
    return (char *)((uintptr_t)principio | (uintptr_t)etiqueta << 56);
}

static void leer(const char *etiquetado) {
    uintptr_t numero = (uintptr_t)etiquetado;
    unsigned char del_puntero = numero >> 56;
    const char *direccion = (const char *)(numero & ~(uintptr_t)0 >> 8);
    unsigned char de_la_memoria = etiqueta_de[(direccion - principio) / GRANO];

    printf("puntero %02x, memoria %02x: ", del_puntero, de_la_memoria);
    if (del_puntero == de_la_memoria)
        printf("lee «%s»\n", direccion);
    else
        printf("no coinciden\n");
}

int main() {
    principio = aligned_alloc(GRANO, BLOQUE);
    snprintf(principio, BLOQUE, "abracadabra");

    char *p = etiquetar(0x2a);
    leer(p);
    etiquetar(0x91);    // lo que haría free: la memoria cambia de etiqueta y el puntero no
    leer(p);
    free(principio);
}
