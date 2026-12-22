#include "asignador.h"
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>

// region: bloque
enum { OCUPADO = 1, ANTERIOR_OCUPADO = 2, MINIMO = 32 };

struct bloque {
    size_t etiqueta;                     // el tamaño, múltiplo de 16, y dos marcas en los bits de abajo
    struct bloque *siguiente, *anterior; // solo si está libre; si no, aquí empiezan los datos
};
// endregion

// region: globales
static struct bloque lista; // no es un hueco: marca dónde empieza y acaba la lista
static struct bloque *primero, *por_aqui;
static enum politica elegida;
size_t mirados;
// endregion

// region: vecinos
static size_t mide(const struct bloque *b) { return b->etiqueta & ~(size_t)15; }

static struct bloque *el_que_sigue(struct bloque *b) {
    return (struct bloque *)((char *)b + mide(b));
}

// Los ocho últimos bytes de un hueco repiten su tamaño.
static size_t *pie(struct bloque *b) { return (size_t *)el_que_sigue(b) - 1; }

// Solo vale si el de antes está libre: si no, ahí no hay un pie.
static struct bloque *el_de_antes(struct bloque *b) {
    size_t suyo = ((size_t *)b)[-1];
    return (struct bloque *)((char *)b - suyo);
}
// endregion

// region: lista
static void meter(struct bloque *b) {
    struct bloque *tras = &lista;
    if (elegida != PRIMERO) // la lista se guarda por orden de dirección
        while (tras->siguiente != &lista && tras->siguiente < b) tras = tras->siguiente;
    b->siguiente = tras->siguiente;
    b->anterior = tras;
    tras->siguiente->anterior = b;
    tras->siguiente = b;
}

static void sacar(struct bloque *b) {
    if (por_aqui == b) por_aqui = b->siguiente;
    b->anterior->siguiente = b->siguiente;
    b->siguiente->anterior = b->anterior;
}
// endregion

// region: iniciar
void iniciar(size_t bytes, enum politica politica) {
    char *terreno = mmap(nullptr, bytes, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (terreno == MAP_FAILED) abort();
    lista.siguiente = lista.anterior = por_aqui = &lista;
    elegida = politica;
    mirados = 0;
    primero = (struct bloque *)(terreno + 8);
    primero->etiqueta = (bytes - 16) | ANTERIOR_OCUPADO;
    *pie(primero) = mide(primero);
    el_que_sigue(primero)->etiqueta = OCUPADO; // un bloque de tamaño cero que nunca se libera
    meter(primero);
}
// endregion

// region: buscar
static struct bloque *buscar(size_t hace_falta) {
    struct bloque *desde = elegida == SIGUIENTE ? por_aqui : &lista;
    struct bloque *b = desde, *mejor = nullptr;
    do {
        mirados++;
        if (mide(b) >= hace_falta) { // `lista` mide cero, así que nunca se elige
            if (elegida <= SIGUIENTE) return b;
            if (mejor == nullptr || (elegida == MEJOR ? mide(b) < mide(mejor) : mide(b) > mide(mejor)))
                mejor = b;
        }
        b = b->siguiente;
    } while (b != desde);
    return mejor;
}
// endregion

// region: pedir
void *pedir(size_t bytes) {
    if (bytes > PTRDIFF_MAX) return nullptr; // si no, la suma de abajo daría la vuelta
    size_t hace_falta = (bytes + 8 + 15) & ~(size_t)15;
    if (hace_falta < MINIMO) hace_falta = MINIMO;
    struct bloque *b = buscar(hace_falta);
    if (b == nullptr) return nullptr;
    sacar(b);
    size_t sobra = mide(b) - hace_falta;
    if (sobra >= MINIMO) {
        b->etiqueta = hace_falta | (b->etiqueta & ANTERIOR_OCUPADO);
        struct bloque *resto = el_que_sigue(b);
        resto->etiqueta = sobra | ANTERIOR_OCUPADO;
        *pie(resto) = sobra;
        meter(resto);
        if (elegida == SIGUIENTE) por_aqui = resto;
    } else {
        el_que_sigue(b)->etiqueta |= ANTERIOR_OCUPADO;
    }
    b->etiqueta |= OCUPADO;
    return (char *)b + 8;
}
// endregion

// region: liberar
void liberar(void *p) {
    if (p == nullptr) return;
    struct bloque *b = (struct bloque *)((char *)p - 8);
    size_t tamano = mide(b);
    struct bloque *detras = el_que_sigue(b);
    if (!(detras->etiqueta & OCUPADO)) {
        sacar(detras);
        tamano += mide(detras);
    }
    if (!(b->etiqueta & ANTERIOR_OCUPADO)) {
        b = el_de_antes(b);
        sacar(b);
        tamano += mide(b);
    }
    b->etiqueta = tamano | ANTERIOR_OCUPADO;
    *pie(b) = tamano;
    el_que_sigue(b)->etiqueta &= ~(size_t)ANTERIOR_OCUPADO;
    meter(b);
}
// endregion

// region: pintar
void pintar(const char *que) {
    printf("%s", que);
    for (struct bloque *b = primero; mide(b) != 0; b = el_que_sigue(b))
        printf(b->etiqueta & OCUPADO ? " [%zu]" : "  %zu ", mide(b));
    printf("\n");
}
// endregion
