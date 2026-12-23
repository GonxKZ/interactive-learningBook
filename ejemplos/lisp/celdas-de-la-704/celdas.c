#include <stdint.h>
#include <stdio.h>

// region: palabra
// Una palabra de 36 bits: signo y prefijo (3), decremento (15), tag (3) y dirección (15).
typedef uint64_t palabra;
constexpr palabra signo = 1ull << 35;
constexpr int decremento = 18;

static palabra memoria[1 << 15];

static int car(int donde) { return memoria[donde] & 077777; }
static int cdr(int donde) { return memoria[donde] >> decremento & 077777; }
// endregion

// region: libre
enum { NIL = 0, PRIMERA = 0100, CUANTAS = 8 };
static int libre, registros_base[2], ciclos;

static void encadena(int donde) {
    memoria[donde] = (palabra)libre << decremento;
    libre = donde;
}
// endregion

// region: recupera
static bool es_celda(int donde) { return donde >= PRIMERA && donde < PRIMERA + CUANTAS; }

static void marca(int donde) {
    if (!es_celda(donde) || memoria[donde] & signo) return;
    memoria[donde] |= signo;
    marca(car(donde));
    marca(cdr(donde));
}

static void recupera(void) {
    ciclos++;
    for (int i = 0; i < 2; i++) marca(registros_base[i]);
    int devueltas = 0;
    for (int donde = PRIMERA + CUANTAS - 1; donde >= PRIMERA; donde--) {
        if (memoria[donde] & signo) memoria[donde] &= ~signo;
        else { encadena(donde); devueltas++; }
    }
    printf("ciclo %d: vuelven %d de %d\n", ciclos, devueltas, CUANTAS);
}
// endregion

// region: cons
static int cons(int a, int d) {
    if (libre == NIL) recupera();
    if (libre == NIL) { puts("no queda ninguna"); return NIL; }
    int donde = libre;
    libre = cdr(donde);
    memoria[donde] = (palabra)d << decremento | (palabra)a;
    return donde;
}
// endregion

static void ensena(const char *que, int desde) {
    printf("%s\n", que);
    for (int donde = desde; donde != NIL; donde = cdr(donde))
        printf("  %05o: %012llo  car %05o  cdr %05o\n", donde, (unsigned long long)memoria[donde], car(donde), cdr(donde));
}

// Un átomo es la dirección de su ficha, que aquí no hace falta.
enum { A = 01001, B = 01002, C = 01003, X = 01030 };

static void borra_a_mano(void) {
    // region: a-mano
    int una = cons(A, cons(B, cons(C, NIL)));
    int otra = cons(B, cdr(una));

    for (int donde = una, sigue; donde != NIL; donde = sigue) {
        sigue = cdr(donde);
        encadena(donde);
    }
    cons(X, cons(X, cons(X, NIL)));
    // endregion
    ensena("(B B C), después de borrar la otra y escribir encima", otra);
}

int main(int cuantos, char **) {
    for (int donde = PRIMERA + CUANTAS - 1; donde >= PRIMERA; donde--) encadena(donde);
    if (cuantos > 1) return borra_a_mano(), 0;

    // region: lista
    registros_base[0] = cons(A, cons(B, cons(C, NIL)));
    registros_base[1] = cons(B, cdr(registros_base[0]));
    // endregion
    ensena("(A B C)", registros_base[0]);
    ensena("(B B C), que comparte las dos últimas", registros_base[1]);

    // region: gasta
    registros_base[0] = NIL;
    for (int i = 0; i < 9; i++) cons(A, NIL);
    // endregion
    ensena("(B B C), después del ciclo", registros_base[1]);
}
