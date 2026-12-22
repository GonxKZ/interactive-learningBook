#include <stdio.h>

typedef struct { const char *nombre; int computo, periodo; } Tarea;

// region: respuesta
/** Como en el capítulo, y además espera `bloqueo` ms a que una menos urgente suelte el mutex. */
static int respuesta(const Tarea *t, int i, int bloqueo) {
    int r = t[i].computo + bloqueo;
    for (;;) {
        int nueva = t[i].computo + bloqueo;
        for (int j = 0; j < i; j++) nueva += (r + t[j].periodo - 1) / t[j].periodo * t[j].computo;
        if (nueva == r || nueva > t[i].periodo) return nueva;
        r = nueva;
    }
}
// endregion

int main(void) {
    Tarea t[] = {{"motor", 1, 5}, {"sensor", 2, 7}, {"pantalla", 20, 40}};
    enum { TAREAS = sizeof t / sizeof t[0] };
    puts("la pantalla tiene el mutex   motor   sensor   pantalla");
    for (int trozo = 0; trozo <= 5; trozo++) {
        printf("%21d ms   ", trozo);
        for (int i = 0; i < TAREAS; i++) {
            // Mientras lo tiene corre con la prioridad del motor, así que retrasa a las dos de encima.
            int r = respuesta(t, i, i < TAREAS - 1 ? trozo : 0);
            printf("%4d %s  ", r, r <= t[i].periodo ? "sí" : "NO");
        }
        puts("");
    }
}
