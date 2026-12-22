#include <stdint.h>
#include <stdio.h>
#include <time.h>

// NUMERO y OP llegan en la orden de compilar, con -D.
#define N 1920 // se deja repartir entre 1, 2, 3, 4, 6 y 8

NUMERO una(const NUMERO *v) {
    NUMERO a = 1;
    for (int i = 0; i < N; i++)
        a = a OP v[i];
    return a;
}

NUMERO dos(const NUMERO *v) {
    NUMERO a = 1, b = 1;
    for (int i = 0; i < N; i += 2) {
        a = a OP v[i];
        b = b OP v[i + 1];
    }
    return a + b;
}

// region: tres
NUMERO tres(const NUMERO *v) {
    NUMERO a = 1, b = 1, c = 1;
    for (int i = 0; i < N; i += 3) {
        a = a OP v[i];
        b = b OP v[i + 1];
        c = c OP v[i + 2];
    }
    return a + b + c;
}
// endregion

NUMERO cuatro(const NUMERO *v) {
    NUMERO a = 1, b = 1, c = 1, d = 1;
    for (int i = 0; i < N; i += 4) {
        a = a OP v[i];
        b = b OP v[i + 1];
        c = c OP v[i + 2];
        d = d OP v[i + 3];
    }
    return a + b + c + d;
}

NUMERO seis(const NUMERO *v) {
    NUMERO a = 1, b = 1, c = 1, d = 1, e = 1, f = 1;
    for (int i = 0; i < N; i += 6) {
        a = a OP v[i];
        b = b OP v[i + 1];
        c = c OP v[i + 2];
        d = d OP v[i + 3];
        e = e OP v[i + 4];
        f = f OP v[i + 5];
    }
    return a + b + c + d + e + f;
}

NUMERO ocho(const NUMERO *v) {
    NUMERO a = 1, b = 1, c = 1, d = 1, e = 1, f = 1, g = 1, h = 1;
    for (int i = 0; i < N; i += 8) {
        a = a OP v[i];
        b = b OP v[i + 1];
        c = c OP v[i + 2];
        d = d OP v[i + 3];
        e = e OP v[i + 4];
        f = f OP v[i + 5];
        g = g OP v[i + 6];
        h = h OP v[i + 7];
    }
    return a + b + c + d + e + f + g + h;
}

double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

NUMERO v[N];
volatile NUMERO resultado; // lo que se guarda aquí, el compilador no lo tira

// La mejor de 3000 pasadas, en nanosegundos por operación.
double mejor(NUMERO (*cadenas)(const NUMERO *)) {
    double menor = 1e9;
    for (int vez = 0; vez < 3000; vez++) {
        double antes = nanosegundos();
        resultado = cadenas(v);
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    return menor / N;
}

int main(int argc, char **argv) {
    for (int i = 0; i < N; i++)
        v[i] = 2 * i + 3;
    printf("%-12s", argc > 1 ? argv[1] : "");
    printf(" %5.2f", mejor(una));
    printf(" %5.2f", mejor(dos));
    printf(" %5.2f", mejor(tres));
    printf(" %5.2f", mejor(cuatro));
    printf(" %5.2f", mejor(seis));
    printf(" %5.2f\n", mejor(ocho));
}
