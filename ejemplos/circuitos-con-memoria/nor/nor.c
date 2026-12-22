#include <stdio.h>

int q, q_barra;

int nor(int a, int b) { return !(a || b); }

void prueba(int s, int r, int guardado) {
    q = guardado;
    q_barra = !guardado;
    for (int paso = 0; paso < 6; paso++) {
        int nueva_q = nor(r, q_barra);
        q_barra = nor(s, q);
        q = nueva_q;
    }
    printf("S=%d R=%d, guardaba %d: Q=%d y la otra salida=%d\n", s, r, guardado, q, q_barra);
}

int main(void) {
    for (int caso = 0; caso < 8; caso++)
        prueba(caso >> 2 & 1, caso >> 1 & 1, caso & 1);
    return 0;
}
