#include <stdio.h>
#include <stdlib.h>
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
static void simular(const char *regla, bool por_plazo, int computo_de_a) {
    Tarea t[TAREAS] = {{'A', computo_de_a, 5, 0, 0}, {'B', 4, 7, 0, 0}};
    int  tarde[TAREAS] = {0};
    char dibujo[HASTA + 1];
    memset(dibujo, '.', HASTA);
    dibujo[HASTA] = '\0';
    for (int ahora = 0; ahora <= HASTA; ahora++) {
        for (int i = 0; i < TAREAS; i++) {
            if (ahora % t[i].periodo != 0) continue;
            if (t[i].queda > 0) tarde[i]++;      // venció sin acabar, y se tira lo que faltaba
            t[i].queda = t[i].computo;
            t[i].plazo = ahora + t[i].periodo;
        }
        Tarea *corre = elegir(t, por_plazo);
        if (corre == NULL || ahora == HASTA) continue;
        corre->queda--;
        dibujo[ahora] = corre->nombre;
    }
    printf("%s  %s  A incumple %d de %d, B %d de %d\n", regla, dibujo, tarde[0], HASTA / 5, tarde[1], HASTA / 7);
}
// endregion

int main(int cuantos, char **argumentos) {
    int computo_de_a = cuantos > 1 ? atoi(argumentos[1]) : 2;
    simular("RM ", false, computo_de_a);
    simular("EDF", true, computo_de_a);
}
