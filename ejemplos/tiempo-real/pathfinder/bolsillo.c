#include "bolsillo.h"
#include <stdio.h>
#include <string.h>

void cambiar(uint64_t **mia, uint64_t *la_otra);

enum { PALABRAS = 1024 };
static _Alignas(16) uint64_t pilas[TAREAS][PALABRAS];
static uint64_t *pila_main;
static char dibujo[TAREAS][FIN + 1];
static Tarea *actual;
Tarea tareas[TAREAS];
int ahora;

void crear(int cual, const char *nombre, int prioridad, void (*funcion)(void)) {
    uint64_t *cima = pilas[cual] + PALABRAS;
    *--cima = 0;
    *--cima = (uint64_t)funcion;
    for (int i = 0; i < 6; i++) *--cima = 0;
    tareas[cual] = (Tarea){cima, nombre, prioridad, prioridad, 0, NULL, 0};
    memset(dibujo[cual], '.', FIN);
}

void parar(void) {
    printf("tic       ");
    for (int t = 0; t < FIN; t++) printf("%d", t % 10);
    for (int i = 0; i < TAREAS; i++) printf("\n%-9s %s", tareas[i].nombre, dibujo[i]);
    puts("");
    fflush(stdout);
    cambiar(&actual->cima, pila_main);
}

static Tarea *elegir(void) {
    Tarea *mejor = NULL;
    for (int i = 0; i < TAREAS; i++) {
        Tarea *t = &tareas[i];
        if (t->despierta > ahora || t->espera != NULL) continue;
        // En un empate sigue la que estaba corriendo.
        bool sigue = mejor != NULL && t == actual && t->prioridad == mejor->prioridad;
        if (mejor == NULL || t->prioridad > mejor->prioridad || sigue) mejor = t;
    }
    return mejor;
}

/** Pasa un tic: lo gasta la tarea que haya, o nadie. */
static void tic(Tarea *quien) {
    for (int i = 0; i < TAREAS; i++) {
        if (tareas[i].espera != NULL) dibujo[i][ahora] = 'x';
        if (&tareas[i] == quien) dibujo[i][ahora] = '#';
    }
    ahora++;
    if (ahora == FIN) parar();
}

static void planificar(void) {
    Tarea *mejor;
    while ((mejor = elegir()) == NULL) tic(NULL);
    if (mejor == actual) return;
    Tarea *antes = actual;
    actual = mejor;
    cambiar(&antes->cima, mejor->cima);
}

void arrancar(void) {
    actual = elegir();
    cambiar(&pila_main, actual->cima);
}

void trabajar(int tics) {
    for (int i = 0; i < tics; i++) {
        tic(actual);
        planificar();          // puede haber despertado otra más urgente
    }
}

void hasta(int tic) {
    actual->despierta = tic;
    planificar();
}

// region: mutex
void tomar(Mutex *mutex) {
    while (mutex->duena != NULL) {
        actual->espera = mutex;
#ifdef HERENCIA
        if (mutex->duena->prioridad < actual->prioridad)
            mutex->duena->prioridad = actual->prioridad;
#endif
        planificar();          // aquí se queda hasta que alguien lo suelte
    }
    mutex->duena = actual;
    actual->tomados++;
#ifdef TECHO
    if (actual->prioridad < mutex->techo) actual->prioridad = mutex->techo;
#endif
}

void soltar(Mutex *mutex) {
    mutex->duena = NULL;
    if (--actual->tomados == 0) actual->prioridad = actual->propia;   // hasta el último, no
    for (int i = 0; i < TAREAS; i++) {
        if (tareas[i].espera == mutex) tareas[i].espera = NULL;
    }
    planificar();              // quien lo esperaba puede ser más urgente
}
// endregion
