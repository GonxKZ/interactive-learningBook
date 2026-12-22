#include <limits.h>
#include <stdckdint.h>
#include <stdio.h>

int cabe(int a, int b) {
    if (b > 0) {
        return a <= INT_MAX - b;
    }
    return a >= INT_MIN - b;
}

int main(void) {
    int casos[] = {INT_MIN, INT_MIN + 1, -100, -1, 0, 1, 100, INT_MAX - 1, INT_MAX};
    int n = sizeof casos / sizeof casos[0];
    int distintas = 0;
    int no_caben = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            int suma;
            int se_pasa = ckd_add(&suma, casos[i], casos[j]);
            no_caben += se_pasa;
            if (se_pasa == cabe(casos[i], casos[j])) {
                distintas++;
            }
        }
    }
    printf("%d parejas, %d no caben, %d respuestas distintas\n", n * n, no_caben, distintas);
}
