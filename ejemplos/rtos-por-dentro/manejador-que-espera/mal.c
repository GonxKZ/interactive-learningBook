#include <signal.h>
#include <stdio.h>
#include "bolsillo.h"

// region: manejador
static void manejador(int senal) {
    (void)senal;
    printf("%2d      manejador: empieza la conversión\n", ahora);
    dormir(4);                              // «espero a que termine»
    printf("%2d      manejador: dato listo\n", ahora);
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
    arrancar(8);
}
