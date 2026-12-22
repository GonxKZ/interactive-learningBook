#include <stdio.h>
#include <time.h>

#define N 1000
#define TANDAS 200000

// region: uno
double con_uno(const double x[], int n) {
    double s = 0;
    for (int i = 0; i < n; i++)
        s += x[i];
    return s;
}
// endregion

// region: cuatro
double con_cuatro(const double x[], int n) {
    double s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    for (int i = 0; i < n; i += 4) {
        s0 += x[i];
        s1 += x[i + 1];
        s2 += x[i + 2];
        s3 += x[i + 3];
    }
    return s0 + s1 + s2 + s3;
}
// endregion

double con_dos(const double x[], int n) {
    double s0 = 0, s1 = 0;
    for (int i = 0; i < n; i += 2) {
        s0 += x[i];
        s1 += x[i + 1];
    }
    return s0 + s1;
}

double con_ocho(const double x[], int n) {
    double s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, s5 = 0, s6 = 0, s7 = 0;
    for (int i = 0; i < n; i += 8) {
        s0 += x[i];
        s1 += x[i + 1];
        s2 += x[i + 2];
        s3 += x[i + 3];
        s4 += x[i + 4];
        s5 += x[i + 5];
        s6 += x[i + 6];
        s7 += x[i + 7];
    }
    return s0 + s1 + s2 + s3 + s4 + s5 + s6 + s7;
}

static double cronometrar(double sumar(const double *, int), const double x[], double *total) {
    double mejor = 1e9;
    for (int i = 0; i < TANDAS; i++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        *total = sumar(x, N);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < mejor) mejor = ns;
    }
    return mejor / N;
}

int main(void) {
    static double x[N];
    for (int i = 0; i < N; i++) x[i] = 1.0 / (i + 1);
    double (*formas[])(const double *, int) = {con_uno, con_dos, con_cuatro, con_ocho};
    double total;
    cronometrar(con_uno, x, &total);        // para que el reloj del núcleo suba del todo
    double uno = cronometrar(con_uno, x, &total);
    for (int i = 0; i < 4; i++) {
        double ns = cronometrar(formas[i], x, &total);
        printf("con %d: %.1f veces más rápido, total %.17g\n", 1 << i, uno / ns, total);
    }
}
