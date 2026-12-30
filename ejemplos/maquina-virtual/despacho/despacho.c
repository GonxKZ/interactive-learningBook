#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { CARGA, GUARDA, CONST, SUMA, MUL, RESTO, MENOR, SI_FALSO, SALTA, FIN };

/* s = 0; para i en 0..n { s = s + i * i % 7; }
 * El hueco 0 es s, el 1 es i y el 2 es n. */
static const int32_t PROGRAMA[] = {
    CARGA,    1, CARGA, 2, MENOR,        /*  0: i < n             */
    SI_FALSO, 29,                        /*  5: si no, al final   */
    CARGA,    0, CARGA, 1, CARGA, 1,     /*  7: s, i, i           */
    MUL,      CONST, 7, RESTO, SUMA,     /* 13: s + i * i % 7     */
    GUARDA,   0,                         /* 18: s = …             */
    CARGA,    1, CONST, 1, SUMA,         /* 20: i + 1             */
    GUARDA,   1,                         /* 25: i = …             */
    SALTA,    0,                         /* 27                    */
    FIN,                                 /* 29                    */
};

// region: switch
int64_t con_switch(const int32_t *codigo, int64_t *hueco) {
    int64_t pila[8], *cima = pila;
    const int32_t *ip = codigo;
    for (;;) {
        switch (*ip++) {
        case CARGA:
            *cima++ = hueco[*ip++];
            break;
        case GUARDA:
            hueco[*ip++] = *--cima;
            break;
        case CONST:
            *cima++ = *ip++;
            break;
        case SUMA:
            cima--;
            cima[-1] += cima[0];
            break;
        case MUL:
            cima--;
            cima[-1] *= cima[0];
            break;
        case RESTO:
            cima--;
            cima[-1] %= cima[0];
            break;
        case MENOR:
            cima--;
            cima[-1] = cima[-1] < cima[0];
            break;
        case SI_FALSO:
            ip = *--cima ? ip + 1 : codigo + *ip;
            break;
        case SALTA:
            ip = codigo + *ip;
            break;
        case FIN:
            return hueco[0];
        }
    }
}
// endregion

// region: goto
int64_t con_goto(const int32_t *codigo, int64_t *hueco) {
    static const void *const adonde[] = {
        &&carga, &&guarda, &&constante, &&suma, &&mul,
        &&resto, &&menor, &&si_falso, &&salta, &&fin,
    };
    int64_t pila[8], *cima = pila;
    const int32_t *ip = codigo;
#define SIGUIENTE goto *adonde[*ip++]
    SIGUIENTE;
carga:
    *cima++ = hueco[*ip++];
    SIGUIENTE;
guarda:
    hueco[*ip++] = *--cima;
    SIGUIENTE;
constante:
    *cima++ = *ip++;
    SIGUIENTE;
suma:
    cima--;
    cima[-1] += cima[0];
    SIGUIENTE;
mul:
    cima--;
    cima[-1] *= cima[0];
    SIGUIENTE;
resto:
    cima--;
    cima[-1] %= cima[0];
    SIGUIENTE;
menor:
    cima--;
    cima[-1] = cima[-1] < cima[0];
    SIGUIENTE;
si_falso:
    ip = *--cima ? ip + 1 : codigo + *ip;
    SIGUIENTE;
salta:
    ip = codigo + *ip;
    SIGUIENTE;
fin:
    return hueco[0];
#undef SIGUIENTE
}
// endregion

/* ./despacho switch 1000    ./despacho goto 1000 */
int main(int argc, char **argv) {
    int64_t n = argc > 2 ? strtoll(argv[2], NULL, 10) : 1000;
    int64_t hueco[] = {0, 0, n};
    bool saltos = argc > 1 && strcmp(argv[1], "goto") == 0;
    int64_t s = (saltos ? con_goto : con_switch)(PROGRAMA, hueco);
    printf("%lld\n", (long long)s);
}
