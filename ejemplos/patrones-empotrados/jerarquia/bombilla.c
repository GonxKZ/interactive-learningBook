#include "motor.h"
#include <stdio.h>

static const Estado funcionando, verde, rojo, averiado;
static void avisar(Evento evento);

static const Estado *en_verde(Evento e) { return e == TIEMPO ? &rojo : NULL; }
static const Estado *en_rojo(Evento e)  { return e == TIEMPO ? &verde : NULL; }
static const Estado *en_funcionando(Evento e) { return e == AVERIA ? &averiado : NULL; }
static const Estado *en_averiado(Evento e)    { return e == REPARADO ? &funcionando : NULL; }

static void arranca(void)  { puts("    arranca el reloj de las luces"); }
static void para(void)     { puts("    para el reloj de las luces"); }
static void da_verde(void) { puts("    enciende la verde"); }
static void no_verde(void) { puts("    apaga la verde"); }
// region: rojo
static void da_rojo(void) {
    puts("    enciende la roja");
    puts("    ¡está fundida!");
    avisar(AVERIA);
}
// endregion
static void no_rojo(void)  { puts("    apaga la roja"); }
static void parpadea(void) { puts("    pone la ámbar a parpadear"); }
static void no_parpadea(void) { puts("    deja de parpadear"); }

static const Estado funcionando = {"funcionando", NULL, &verde, arranca, para, en_funcionando};
static const Estado verde = {"verde", &funcionando, NULL, da_verde, no_verde, en_verde};
static const Estado rojo = {"rojo", &funcionando, NULL, da_rojo, no_rojo, en_rojo};
static const Estado averiado = {"averiado", NULL, NULL, parpadea, no_parpadea, en_averiado};

// region: avisar
#ifdef COLA
static Evento cola[8];
static int hay;

static void avisar(Evento evento) { if (hay < 8) cola[hay++] = evento; }

static void llega(Evento evento) {
    avisar(evento);
    for (int i = 0; i < hay; i++) procesar(cola[i]);   // de uno en uno, y cada uno entero
    hay = 0;
}
#else
static void avisar(Evento evento) { procesar(evento); }
static void llega(Evento evento) { procesar(evento); }
#endif
// endregion

int main(void) {
    puts("al empezar");
    empezar(&funcionando);
    puts("tiempo");
    llega(TIEMPO);
    printf("el programa cree que está en %s\n", actual->nombre);
}
