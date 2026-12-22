#include <stdio.h>
#include <string.h>

// region: tareas
typedef struct {
    char nombre;
    int  computo, periodo;     // y el plazo es el periodo
    int  queda, plazo;         // del trabajo que tiene entre manos
} Tarea;

enum { TAREAS = 2, HASTA = 35 };        // en el 35 vuelven a coincidir
// endregion

// region: elegir
static bool antes(const Tarea *a, const Tarea *b, bool por_plazo) {
    return por_plazo ? a->plazo < b->plazo : a->periodo < b->periodo;
}

static Tarea *elegir(Tarea *t, bool por_plazo) {
    Tarea *mejor = NULL;
    for (int i = 0; i < TAREAS; i++) {
        if (t[i].queda > 0 && (mejor == NULL || antes(&t[i], mejor, por_plazo))) mejor = &t[i];
    }
    return mejor;
}
// endregion

// region: simular
static void simular(const char *regla, bool por_plazo) {
    Tarea t[TAREAS] = {{'A', 2, 5, 0, 0}, {'B', 4, 7, 0, 0}};
    char dibujo[HASTA + 1];
    memset(dibujo, '.', HASTA);
    dibujo[HASTA] = '\0';
    for (int ahora = 0; ahora < HASTA; ahora++) {
        for (int i = 0; i < TAREAS; i++) {
            if (ahora % t[i].periodo != 0) continue;
            if (t[i].queda > 0) {
                dibujo[ahora] = '\0';
                printf("%s %s  %c incumple su plazo del %d\n", regla, dibujo, t[i].nombre, ahora);
                return;
            }
            t[i].queda = t[i].computo;
            t[i].plazo = ahora + t[i].periodo;
        }
        Tarea *corre = elegir(t, por_plazo);
        if (corre == NULL) continue;
        corre->queda--;
        dibujo[ahora] = corre->nombre;
    }
    printf("%s %s  nadie llega tarde\n", regla, dibujo);
}
// endregion

int main(void) {
    simular("RM ", false);
    simular("EDF", true);
}
