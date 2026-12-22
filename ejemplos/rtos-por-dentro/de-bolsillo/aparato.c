#include <stdio.h>
#include "bolsillo.h"

static void sensor(void) {
    for (int lectura = 1;; lectura++) {
        printf("%2d  sensor: lectura %d\n", ahora, lectura);
        dormir(5);
    }
}

static void led(void) {
    for (;;) {
        printf("%2d  LED encendido\n", ahora);
        dormir(2);
        printf("%2d  LED apagado\n", ahora);
        dormir(3);
    }
}

int main(void) {
    crear("LED", 1, led);
    crear("sensor", 2, sensor);
    arrancar(12);
}
