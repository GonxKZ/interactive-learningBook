#include "marco.h"
#include <stdio.h>

enum { FLANCO = 1, PULSADO };

static Objeto boton, luz;
Objeto *const objetos[] = {&boton, &luz, NULL};

// region: boton
static void tratar_boton(Evento e) {
    static bool cable, apretado;              // cómo ha quedado el cable, y lo último que dimos por bueno
    if (e.que == FLANCO) { cable = e.dato; despertar_en(&boton, 20); }
    if (e.que == TIEMPO && cable != apretado) {
        apretado = cable;
        if (apretado) publicar(&luz, PULSADO, 0);
    }
}

static void tratar_luz(Evento e) {
    static bool encendida;
    if (e.que == PULSADO) encendida = !encendida;
    printf("%4d ms  la luz está %s\n", ahora, encendida ? "encendida" : "apagada");
}
// endregion

static Objeto boton = {.nombre = "boton", .tratar = tratar_boton};
static Objeto luz = {.nombre = "luz", .tratar = tratar_luz};

// region: main
int main(void) {
    // Una pulsación de verdad: el metal rebota al bajar y al subir.
    static const int cambia[] = {100, 101, 103, 104, 107, 350, 352, 353, 900, 902, 905, 1100};
    bool pata = false;
    int siguiente = 0, flancos = 0;
    while (ahora < 1500) {
        un_milisegundo();
        if (siguiente < (int)(sizeof cambia / sizeof cambia[0]) && cambia[siguiente] == ahora) {
            pata = !pata;
            flancos++;
            siguiente++;
            publicar(&boton, FLANCO, pata);   // esto es todo lo que hace la interrupción
        }
        atender();
    }
    printf("el cable ha cambiado %d veces\n", flancos);
}
// endregion
