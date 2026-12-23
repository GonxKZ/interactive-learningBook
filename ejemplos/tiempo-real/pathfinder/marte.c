#include "bolsillo.h"
#include <stdio.h>
#include <stdlib.h>

enum { CICLO = 12 };                     // un ciclo del bus: 0,125 s en Marte
static Mutex tuberia = {NULL, 3};
static int carga;                        // tics que trabajan las tareas medias
static bool repartido;

// region: tareas
static void bc_sched(void) {             // prioridad 4
    for (int ciclo = 0;; ciclo++) {
        hasta(ciclo * CICLO);
        if (ciclo > 0 && !repartido) {
            printf("tic %d: bc_dist no ha terminado. Se reinicia el ordenador\n\n", ahora);
            parar();
        }
        repartido = false;
        trabajar(1);                     // prepara el ciclo siguiente
    }
}

static void bc_dist(void) {              // prioridad 3
    for (int ciclo = 0;; ciclo++) {
        hasta(ciclo * CICLO + 3);        // el bus ha terminado
        trabajar(1);
        tomar(&tuberia);                 // los datos del tiempo van por aquí
        trabajar(1);
        soltar(&tuberia);
        repartido = true;
        printf("tic %d: bc_dist ha repartido los datos\n", ahora);
    }
}

static void medias(void) {               // prioridad 2
    hasta(2);
    trabajar(carga);
    hasta(FIN);
}

static void meteo(void) {                // prioridad 1
    hasta(1);
    tomar(&tuberia);
    trabajar(2);
    soltar(&tuberia);
    hasta(FIN);
}
// endregion

int main(int cuantos, char **argumentos) {
    carga = cuantos > 1 ? atoi(argumentos[1]) : 10;
    crear(0, "bc_sched", 4, bc_sched);
    crear(1, "bc_dist", 3, bc_dist);
    crear(2, "medias", 2, medias);
    crear(3, "meteo", 1, meteo);
    arrancar();
}
