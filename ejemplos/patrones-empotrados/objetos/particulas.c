#include "marco.h"
#include <stdio.h>

// region: eventos
enum { CONVERTIDO = 1, INCLINACION, FOTO, ENVIADO };

static Objeto sensor, integrador, radio;
Objeto *const objetos[] = {&sensor, &integrador, &radio, NULL};
// endregion

// region: sensor
static int conversion;                        // ms que le faltan al circuito para tener la medida

static void tratar_sensor(Evento e) {
    if (e.que == TIEMPO) {
        conversion = 2;                       // la pone en marcha y no la espera
        despertar_en(&sensor, 10);
    }
    if (e.que == CONVERTIDO) publicar(&integrador, INCLINACION, e.dato);
}
// endregion

// region: integrador
enum { P = 4 };
static int x[P] = {100, 200, 300, 400}, v[P];

static void tratar_integrador(Evento e) {
    static int empuje, pasos;
    if (e.que == INCLINACION) empuje = e.dato;
    if (e.que == TIEMPO) {
        for (int i = 0; i < P; i++) {
            v[i] += empuje;
            x[i] += v[i];
            if (x[i] < 0 || x[i] > 1000) { v[i] = -v[i]; x[i] += v[i]; }
        }
        if (++pasos % 2 == 0) publicar(&radio, FOTO, x[0]);
        despertar_en(&integrador, 20);
    }
}
// endregion

// region: radio
static int por_salir;                         // ms que le faltan a la letra que va por el cable

static void tratar_radio(Evento e) {
    static enum { LIBRE, ENVIANDO } estado;
    static int quedan;
    if (e.que == FOTO && estado == LIBRE) {
        printf("%4d ms  la radio empieza a mandar x = %d\n", ahora, e.dato);
        quedan = 4;
        estado = ENVIANDO;
        por_salir = 3;
    } else if (e.que == FOTO) {
        printf("%4d ms  la radio sigue ocupada y tira x = %d\n", ahora, e.dato);
    } else if (e.que == ENVIADO && --quedan > 0) {
        por_salir = 3;
    } else if (e.que == ENVIADO) {
        printf("%4d ms  la radio ha terminado\n", ahora);
        estado = LIBRE;
    }
}
// endregion

static Objeto sensor = {.nombre = "sensor", .tratar = tratar_sensor, .faltan = 1};
static Objeto integrador = {.nombre = "integrador", .tratar = tratar_integrador, .faltan = 5};
static Objeto radio = {.nombre = "radio", .tratar = tratar_radio};

// region: interrupciones
static void interrupciones(void) {
    un_milisegundo();
    if (conversion > 0 && --conversion == 0) publicar(&sensor, CONVERTIDO, ahora < 60 ? 3 : -3);
    if (por_salir > 0 && --por_salir == 0) publicar(&radio, ENVIADO, 0);
}
// endregion

int main(void) {
    while (ahora < 130) {
        interrupciones();
        atender();
    }
    printf("al final  x = %d %d %d %d\n", x[0], x[1], x[2], x[3]);
}
