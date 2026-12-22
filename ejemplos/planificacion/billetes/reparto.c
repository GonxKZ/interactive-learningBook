#include <stdio.h>

enum { TAREAS = 3 };
static const char *const nombre[TAREAS] = {"A", "B", "C"};
static const int billetes[TAREAS] = {50, 25, 25};
static const int todos = 100;

// region: loteria
static int al_azar(int menor_que) {
    static unsigned semilla = 2026;
    semilla = semilla * 1'103'515'245u + 12'345u;
    return (int)((semilla >> 16) % (unsigned)menor_que);
}

static int por_loteria(void) {
    int premiado = al_azar(todos), quien = 0;
    while (premiado >= billetes[quien]) premiado -= billetes[quien++];
    return quien;
}
// endregion

// region: pasos
static int por_pasos(void) {
    static int recorrido[TAREAS];
    int quien = 0;
    for (int i = 1; i < TAREAS; i++)
        if (recorrido[i] < recorrido[quien]) quien = i;
    recorrido[quien] += 10'000 / billetes[quien];
    return quien;
}
// endregion

static void cuenta(const char *como, int (*elige)(void)) {
    int turnos[TAREAS] = {};
    printf("%s\n", como);
    for (int n = 1; n <= 100'000; n++) {
        turnos[elige()]++;
        if (n != 12 && n != 100 && n != 1'000 && n != 100'000) continue;
        printf("%8d turnos:", n);
        for (int i = 0; i < TAREAS; i++) printf("  %s %5.1f %%", nombre[i], 100.0 * turnos[i] / n);
        printf("\n");
    }
}

int main(void) {
    cuenta("por lotería", por_loteria);
    cuenta("por pasos", por_pasos);
    return 0;
}
