#include "marco.h"
#include <stdio.h>

enum { FLANCO = 1, CORTA, LARGA };

static Objeto boton, luz;
Objeto *const objetos[] = {&boton, &luz, NULL};

// region: boton
static void tratar_boton(Evento e) {
    static enum { SUELTO, BAJANDO, APRETADO, YA_AVISADO, SUBIENDO } estado;
    static bool cable;                        // cómo ha quedado con el último flanco
    static int larga;                         // cuándo se cumple el segundo, o 0 si ya se ha avisado
    if (e.que == FLANCO) cable = e.dato;
    switch (estado) {
    case SUELTO:
        if (e.que == FLANCO) { despertar_en(&boton, 20); estado = BAJANDO; }
        break;
    case BAJANDO:
        if (e.que == FLANCO) despertar_en(&boton, 20);
        if (e.que == TIEMPO && !cable) estado = SUELTO;      // era un chispazo
        if (e.que == TIEMPO && cable) {
            larga = ahora + 1000;
            despertar_en(&boton, 1000);
            estado = APRETADO;
        }
        break;
    case APRETADO:
        if (e.que == TIEMPO) { publicar(&luz, LARGA, 0); larga = 0; estado = YA_AVISADO; }
        if (e.que == FLANCO) { despertar_en(&boton, 20); estado = SUBIENDO; }
        break;
    case YA_AVISADO:
        if (e.que == FLANCO) { despertar_en(&boton, 20); estado = SUBIENDO; }
        break;
    case SUBIENDO:
        if (e.que == FLANCO) despertar_en(&boton, 20);
        if (e.que == TIEMPO && !cable) {
            if (larga != 0) publicar(&luz, CORTA, 0);
            estado = SUELTO;
        }
        if (e.que == TIEMPO && cable) {                      // era un temblor, el dedo sigue ahí
            if (larga != 0) despertar_en(&boton, larga > ahora ? larga - ahora : 1);
            estado = larga != 0 ? APRETADO : YA_AVISADO;
        }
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
    static const int cambia[] = {100, 101, 103, 350, 352, 353, 900, 902, 905, 1400, 1401, 2500, 2501, 2503};
    bool pata = false;
    int siguiente = 0;
    while (ahora < 3000) {
        un_milisegundo();
        if (siguiente < (int)(sizeof cambia / sizeof cambia[0]) && cambia[siguiente] == ahora) {
            pata = !pata;
            siguiente++;
            publicar(&boton, FLANCO, pata);
        }
        atender();
    }
}
