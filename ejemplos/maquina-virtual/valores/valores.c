#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

// region: etiqueta
/* Un valor que dice de qué tipo es. */
struct valor {
    enum { ENT, NUM, BOOL, TEXTO } tipo;
    union {
        int64_t ent;
        double num;
        bool cierto;
        char *texto;
    };
};

struct valor suma(struct valor a, struct valor b) {
    if (a.tipo == ENT && b.tipo == ENT)
        return (struct valor){ENT, .ent = a.ent + b.ent};
    return (struct valor){NUM, .num = a.num + b.num};
}
// endregion

// region: nan
/* Un NaN tiene 51 bits que nadie usa. Una dirección cabe en 48. */
static const uint64_t CAJA = 0xfffc000000000000;

double guarda(const char *texto) {
    uint64_t bits = CAJA | (uintptr_t)texto;
    double caja;
    memcpy(&caja, &bits, sizeof caja);
    return caja;
}
bool es_texto(double caja) {
    uint64_t bits;
    memcpy(&bits, &caja, sizeof bits);
    return (bits & CAJA) == CAJA;
}
const char *saca(double caja) {
    uint64_t bits;
    memcpy(&bits, &caja, sizeof bits);
    return (const char *)(uintptr_t)(bits & ~CAJA);
}
// endregion

int main(void) {
    printf("con etiqueta: %zu bytes\n", sizeof(struct valor));
    double valores[] = {3.5, guarda("hola"), sqrt(-1)};
    printf("en un double: %zu bytes\n\n", sizeof valores[0]);
    for (int i = 0; i < 3; i++) {
        double v = valores[i];
        if (es_texto(v)) printf("un texto, %s\n", saca(v));
        else printf("un número, %f\n", v);
    }
}
