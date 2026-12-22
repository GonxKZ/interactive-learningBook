#include <signal.h>
#include <stdio.h>
#include "bolsillo.h"

// region: cola
enum { HUECOS = 4 };
static char cola[HUECOS];
static int primero, hay;
static Tarea *en_espera;

static bool enviar_desde_manejador(char dato) {
    if (hay == HUECOS) return false;        // no cabe, y no puede esperar
    cola[(primero + hay) % HUECOS] = dato;
    hay++;
    if (en_espera != nullptr) despertar(en_espera);
    return true;
}

static char recibir(void) {
    while (hay == 0) {
        en_espera = actual;
        esperar();
    }
    en_espera = nullptr;
    char dato = cola[primero];
    primero = (primero + 1) % HUECOS;
    hay--;
    return dato;
}
// endregion

// region: manejador
static void manejador(int senal) {
    (void)senal;
    printf("%2d      manejador: dejo el aviso y me voy\n", ahora);
    enviar_desde_manejador('c');
}

static void lectora(void) {
    for (;;) {
        char aviso = recibir();
        printf("%2d      lectora: aviso '%c', empieza la conversión\n", ahora, aviso);
        dormir(4);
        printf("%2d      lectora: dato listo\n", ahora);
    }
}
// endregion

// region: motor
static void motor(void) {
    for (;;) {
        printf("%2d  motor: un paso\n", ahora);
        if (ahora == 2) raise(SIGUSR1);     // justo aquí llega la interrupción
        dormir(1);
    }
}
// endregion

int main(void) {
    signal(SIGUSR1, manejador);
    crear("motor", 2, motor);
    crear("lectora", 1, lectora);
    arrancar(8);
}
