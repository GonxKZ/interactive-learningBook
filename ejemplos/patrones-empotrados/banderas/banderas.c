#include <stdio.h>

// region: eventos
static bool verde = true, ambar, rojo;
static bool averia;                    // si está puesta, el ámbar parpadea

static void tiempo(void) {             // se ha acabado el rato de esta luz
    if (verde)      { verde = false; ambar = true; }
    else if (ambar) { ambar = false; rojo = true; }
    else            { rojo = false;  verde = true; }
}

static void averiado(void) { averia = true; }
static void reparado(void) { averia = false; }
// endregion

static void ver(const char *que) {
    const char *luz = averia ? "ámbar intermitente" : verde ? "verde" : ambar ? "ámbar" : "rojo";
    printf("%s %s\n", que, luz);
}

// region: main
int main(void) {
    ver("al empezar ");
    tiempo();   ver("tiempo     ");
    averiado(); ver("avería     ");
    tiempo();   ver("tiempo     ");
    tiempo();   ver("tiempo     ");
    reparado(); ver("reparado   ");
}
// endregion
