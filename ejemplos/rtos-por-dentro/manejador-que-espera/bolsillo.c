#include <limits.h>
#include "bolsillo.h"

enum { MAXIMO = 4, PALABRAS = 2048 };

void cambiar(uint64_t **mia, uint64_t *la_otra);

static _Alignas(16) uint64_t sitio[MAXIMO][PALABRAS];
static Tarea tareas[MAXIMO];
static int cuantas;
int ahora;
Tarea *actual;

void crear(const char *nombre, int prioridad, void (*funcion)(void)) {
    uint64_t *cima = sitio[cuantas] + PALABRAS;
    *--cima = 0;
    *--cima = (uint64_t)funcion;
    tareas[cuantas++] = (Tarea){cima - 6, nombre, prioridad, 0};
}

// region: elegir
static Tarea *elegir(void) {
    Tarea *mejor = nullptr;
    for (int i = 0; i < cuantas; i++) {
        bool lista = tareas[i].despierta <= ahora;
        if (lista && (mejor == nullptr || tareas[i].prioridad > mejor->prioridad)) {
            mejor = &tareas[i];
        }
    }
    return mejor;
}

static void planificar(void) {
    Tarea *saliente = actual;
    actual = elegir();
    if (actual != saliente) cambiar(&saliente->cima, actual->cima);
}

void dormir(int tics) {
    actual->despierta = ahora + tics;
    planificar();
}

void esperar(void) {
    actual->despierta = INT_MAX;
    planificar();
}

void despertar(Tarea *tarea) {
    tarea->despierta = ahora;
}
// endregion

// region: arrancar
static int ultimo;
static Tarea arranque;

static void inactiva(void) {
    while (ahora < ultimo) {
        ahora++;            // a falta de reloj, el tic lo da ella
        planificar();
    }
    cambiar(&actual->cima, arranque.cima);
}

void arrancar(int tics) {
    ultimo = tics;
    crear("inactiva", 0, inactiva);
    actual = &arranque;
    planificar();
}
// endregion
