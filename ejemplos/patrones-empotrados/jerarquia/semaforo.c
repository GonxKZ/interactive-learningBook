#include "motor.h"
#include <stdio.h>

static const Estado funcionando, verde, ambar, rojo, averiado;

// region: estados
static const Estado *en_verde(Evento e) { return e == TIEMPO ? &ambar : NULL; }
static const Estado *en_ambar(Evento e) { return e == TIEMPO ? &rojo : NULL; }
static const Estado *en_rojo(Evento e)  { return e == TIEMPO ? &verde : NULL; }

static const Estado *en_funcionando(Evento e) { return e == AVERIA ? &averiado : NULL; }
static const Estado *en_averiado(Evento e)    { return e == REPARADO ? &funcionando : NULL; }
// endregion

// region: acciones
static void arranca(void)  { puts("    arranca el reloj de las luces"); }
static void para(void)     { puts("    para el reloj de las luces"); }
static void da_verde(void) { puts("    enciende la verde"); }
static void no_verde(void) { puts("    apaga la verde"); }
static void da_ambar(void) { puts("    enciende la ámbar"); }
static void no_ambar(void) { puts("    apaga la ámbar"); }
static void da_rojo(void)  { puts("    enciende la roja"); }
static void no_rojo(void)  { puts("    apaga la roja"); }
static void parpadea(void) { puts("    pone la ámbar a parpadear"); }
static void no_parpadea(void) { puts("    deja de parpadear"); }
// endregion

// region: arbol
static const Estado funcionando = {"funcionando", NULL, &rojo, arranca, para, en_funcionando};
static const Estado verde = {"verde", &funcionando, NULL, da_verde, no_verde, en_verde};
static const Estado ambar = {"ámbar", &funcionando, NULL, da_ambar, no_ambar, en_ambar};
static const Estado rojo = {"rojo", &funcionando, NULL, da_rojo, no_rojo, en_rojo};
static const Estado averiado = {"averiado", NULL, NULL, parpadea, no_parpadea, en_averiado};
// endregion

int main(void) {
    static const Evento llegan[] = {TIEMPO, AVERIA, TIEMPO, REPARADO};
    static const char *nombres[] = {"tiempo", "avería", "reparado"};
    puts("al empezar");
    empezar(&funcionando);
    for (int i = 0; i < (int)(sizeof llegan / sizeof llegan[0]); i++) {
        puts(nombres[llegan[i]]);
        procesar(llegan[i]);
    }
    printf("acaba en %s\n", actual->nombre);
}
