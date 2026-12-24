#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { LINEAS = 1 << 21, PASOS = 100'000, TANDAS = 20 };

struct linea { int siguiente; int valor; char relleno[56]; };

static int orden[LINEAS];
static volatile int guarda;

// region: dos
/* La dirección de la próxima línea ya está en «orden» antes de empezar. */
static int por_la_lista_de_paradas(const struct linea *lineas, int desde) {
    int suma = 0;
    for (int i = desde; i < desde + PASOS; i++)
        suma += lineas[orden[i]].valor;
    return suma;
}

/* La dirección de la próxima línea está escrita dentro de la línea anterior. */
static int siguiendo_las_senas(const struct linea *lineas, int desde) {
    int suma = 0;
    for (int i = 0, aqui = orden[desde]; i < PASOS; i++) {
        suma += lineas[aqui].valor;
        aqui = lineas[aqui].siguiente;
    }
    return suma;
}
// endregion

static void medir(const char *cual, int (*recorrer)(const struct linea *, int), const struct linea *lineas) {
    double menor = 1e9;
    for (int tanda = 0; tanda < TANDAS; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        guarda = recorrer(lineas, tanda * PASOS);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    printf("%-28s %6.1f ns por línea\n", cual, menor / PASOS);
}

int main(void) {
    struct linea *lineas = aligned_alloc(64, sizeof(struct linea) * LINEAS);
    if (lineas == NULL) return 1;
    srandom(2026);
    for (int i = 0; i < LINEAS; i++) orden[i] = i;
    for (int i = LINEAS - 1; i > 0; i--) {
        int j = random() % (i + 1), otro = orden[i];
        orden[i] = orden[j];
        orden[j] = otro;
    }
    for (int i = 0; i < LINEAS; i++)
        lineas[orden[i]] = (struct linea){.siguiente = orden[(i + 1) % LINEAS], .valor = i};

    medir("Siguiendo las señas", siguiendo_las_senas, lineas);
    medir("Por la lista de paradas", por_la_lista_de_paradas, lineas);
    free(lineas);
}
