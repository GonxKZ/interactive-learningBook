#include <stdio.h>
#include <time.h>

#define PRUEBAS 8
#define RELLENOS 4
#define VUELTAS 30
#define TANDAS 20000

typedef void prueba(long vueltas, long *sitio, double a, double b);
// Están todas en relleno.s.
extern prueba *const tabla_cero[PRUEBAS], *const tabla_registro[PRUEBAS];
extern prueba *const tabla_esperando[PRUEBAS], *const tabla_escritura[PRUEBAS];
extern prueba suma;

static const int cuantas[PRUEBAS] = {40, 60, 80, 100, 180, 200, 300, 320};

static double cronometrar(prueba *p, long vueltas) {
    static long sitio;
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    p(vueltas, &sitio, 2.0, 3.0);
    clock_gettime(CLOCK_MONOTONIC, &despues);
    return ((despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec)) / vueltas;
}

int main(void) {
    prueba *const *const tablas[] = {tabla_cero, tabla_registro, tabla_esperando, tabla_escritura};
    double mejor[PRUEBAS][RELLENOS], ocho_sumas = 1e9;
    for (int i = 0; i < PRUEBAS; i++)
        for (int r = 0; r < RELLENOS; r++) mejor[i][r] = 1e9;
    // En cada tanda se mide todo una vez, y de cada caso queda la tanda más rápida.
    for (int t = 0; t < TANDAS; t++) {
        double ns = cronometrar(suma, 1000);
        if (ns < ocho_sumas) ocho_sumas = ns;
        for (int i = 0; i < PRUEBAS; i++)
            for (int r = 0; r < RELLENOS; r++) {
                ns = cronometrar(tablas[r][i], VUELTAS);
                if (ns < mejor[i][r]) mejor[i][r] = ns;
            }
    }
    double ciclo = ocho_sumas / 8;      // ocho sumas encadenadas tardan ocho ciclos
    puts("ciclos por vuelta");
    puts("instrucciones   xor a cero   escribe un registro   espera el dato   escribe en memoria");
    for (int i = 0; i < PRUEBAS; i++)
        printf("%13d %12.0f %21.0f %16.0f %20.0f\n", cuantas[i], mejor[i][0] / ciclo, mejor[i][1] / ciclo,
               mejor[i][2] / ciclo, mejor[i][3] / ciclo);
}
