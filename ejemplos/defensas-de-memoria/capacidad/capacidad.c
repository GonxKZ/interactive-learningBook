#include <stdint.h>
#include <stdio.h>
#include <string.h>

// region: maquina
// Una capacidad de juguete: 16 bytes, y aparte, si vale o no.
struct capacidad { uint32_t direccion, base, limite, permisos; };
struct registro { struct capacidad c; bool vale; };
enum { LEER = 1, ESCRIBIR = 2 };

static unsigned char memoria[128];
static bool vale[128 / 16]; // una marca por cada 16 bytes
// endregion

// region: permite
static bool permite(struct registro r, uint32_t bytes, uint32_t que) {
    if (!r.vale) { puts("  no: no es una capacidad"); return false; }
    if (r.c.direccion < r.c.base || r.c.direccion + bytes > r.c.limite) {
        puts("  no: se sale de sus límites"); return false;
    }
    if (!(r.c.permisos & que)) { puts("  no: sin permiso"); return false; }
    return true;
}
// endregion

// region: operaciones
static struct registro estrecha(struct registro r, uint32_t base,
                                uint32_t limite, uint32_t permisos) {
    if (base < r.c.base || limite > r.c.limite || permisos & ~r.c.permisos)
        r.vale = false; // pide más de lo que tenía
    r.c = (struct capacidad){base, base, limite, permisos};
    return r;
}

static void escribe_byte(struct registro r, unsigned char dato) {
    if (!permite(r, 1, ESCRIBIR)) return;
    memoria[r.c.direccion] = dato;
    vale[r.c.direccion / 16] = false; // ahí ya no hay una capacidad
}

static void escribe_capacidad(struct registro r, struct registro otra) {
    if (!permite(r, 16, ESCRIBIR)) return;
    memcpy(&memoria[r.c.direccion], &otra.c, 16);
    vale[r.c.direccion / 16] = otra.vale;
}

static struct registro lee_capacidad(struct registro r) {
    struct registro leida = {};
    if (!permite(r, 16, LEER)) return leida;
    memcpy(&leida.c, &memoria[r.c.direccion], 16);
    leida.vale = vale[r.c.direccion / 16];
    return leida;
}
// endregion

static void ensena(struct registro r) {
    if (permite(r, 1, LEER))
        printf("  en el %u hay un %d\n", r.c.direccion,
               memoria[r.c.direccion]);
}

// region: revocar
// Anula las que lleven a ese bloque, en la memoria y en los registros.
static void revoca(uint32_t base, uint32_t limite,
                   struct registro *registros, int cuantos) {
    int cuantas = 0;
    for (int i = 0; i < cuantos; i += 1) {
        struct registro *r = &registros[i];
        if (!r->vale || r->c.base < base || r->c.base >= limite) continue;
        r->vale = false;
        cuantas += 1;
    }
    for (int i = 0; i < 128 / 16; i += 1) {
        struct capacidad c;
        memcpy(&c, &memoria[16 * i], 16);
        if (!vale[i] || c.base < base || c.base >= limite) continue;
        vale[i] = false;
        cuantas += 1;
    }
    printf("  anuladas: %d\n", cuantas);
}
// endregion

// region: principal
static void espacio(struct registro todo) {
    // La ficha: 16 bytes de apodo y una capacidad que lleva a su saldo.
    struct registro ficha = estrecha(todo, 0, 32, LEER | ESCRIBIR);
    struct registro saldo = estrecha(todo, 64, 65, LEER);
    struct registro hueco = ficha;
    hueco.c.direccion = 16;
    escribe_capacidad(hueco, saldo);

    puts("leer el saldo por la ficha");
    ensena(lee_capacidad(hueco));
    puts("escribir en el saldo");
    escribe_byte(lee_capacidad(hueco), 99);
    puts("ensanchar la del saldo para ver el de al lado");
    ensena(estrecha(saldo, 64, 66, LEER));
    puts("un apodo de 17 letras, y volver a leer el saldo");
    for (uint32_t i = 0; i < 17; i += 1) {
        struct registro letra = ficha;
        letra.c.direccion = i;
        escribe_byte(letra, 'A');
    }
    ensena(lee_capacidad(hueco));
}
// endregion

// region: tiempo
static void tiempo(struct registro todo) {
    struct registro registros[] = {
        estrecha(todo, 96, 112, LEER | ESCRIBIR)};
    struct registro una = estrecha(todo, 32, 48, LEER | ESCRIBIR);
    struct registro otra = estrecha(todo, 48, 64, LEER | ESCRIBIR);
    escribe_capacidad(una, registros[0]); // y dos copias en la memoria
    escribe_capacidad(otra, registros[0]);

    puts("se libera el bloque, que queda en cuarentena");
    ensena(lee_capacidad(otra));
    puts("se revoca lo que lleve a él, y ya se puede volver a dar");
    revoca(96, 112, registros, 1);
    ensena(lee_capacidad(otra));
    ensena(registros[0]);
}
// endregion

int main(int cuantas, char **) {
    struct registro todo = {{0, 0, 128, LEER | ESCRIBIR}, true};
    memoria[64] = 10; // el saldo de la ficha
    memoria[65] = 50; // el de otro
    memoria[96] = 7;
    if (cuantas == 1) espacio(todo);
    else tiempo(todo);
}
