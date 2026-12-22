#include "marco.h"
#include <stdio.h>

enum { FLANCO = 1, CORTA, LARGA };

static Objeto boton, luz;
Objeto *const objetos[] = {&boton, &luz, NULL};
static bool pata;

// region: boton
static void tratar_boton(Evento e) {
    static enum { SUELTO, BAJANDO, APRETADO, YA_AVISADO, SUBIENDO } estado;
    switch (estado) {
    case SUELTO:
        if (e.que == FLANCO) { despertar_en(&boton, 20); estado = BAJANDO; }
        break;
    case BAJANDO:
        if (e.que == FLANCO) despertar_en(&boton, 20);
        if (e.que == TIEMPO && pata) { despertar_en(&boton, 1000); estado = APRETADO; }
        if (e.que == TIEMPO && !pata) estado = SUELTO;       // era un chispazo
        break;
    case APRETADO:
        if (e.que == TIEMPO) { publicar(&luz, LARGA, 0); estado = YA_AVISADO; }
        if (e.que == FLANCO) { publicar(&luz, CORTA, 0); despertar_en(&boton, 20); estado = SUBIENDO; }
        break;
    case YA_AVISADO:
        if (e.que == FLANCO) { despertar_en(&boton, 20); estado = SUBIENDO; }
        break;
    case SUBIENDO:
        if (e.que == FLANCO) despertar_en(&boton, 20);
        if (e.que == TIEMPO) estado = SUELTO;
        break;
    }
}
// endregion

static void tratar_luz(Evento e) {
    printf("%4d ms  pulsación %s\n", ahora, e.que == CORTA ? "corta" : "larga");
}

static Objeto boton = {.nombre = "boton", .tratar = tratar_boton};
static Objeto luz = {.nombre = "luz", .tratar = tratar_luz};

int main(void) {
    static const int cambia[] = {100, 101, 103, 350, 352, 353, 900, 902, 905, 2500, 2501, 2503};
    int siguiente = 0;
    while (ahora < 3000) {
        un_milisegundo();
        if (siguiente < (int)(sizeof cambia / sizeof cambia[0]) && cambia[siguiente] == ahora) {
            pata = !pata;
            siguiente++;
            publicar(&boton, FLANCO, 0);
        }
        atender();
    }
}
