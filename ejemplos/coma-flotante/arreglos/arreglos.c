#include <stdint.h>
#include <stdio.h>

#define PASOS 12800

int main(void) {
    float avance = 0.05f / 128;

    int celda = 10000;
    float dentro = 0;
    for (int i = 0; i < PASOS; i++) {
        dentro = dentro + avance;
        if (dentro >= 1) {
            dentro = dentro - 1;
            celda = celda + 1;
        }
    }
    printf("celda y resto: %d m y %.6f m\n", celda, dentro);

    double posicion = 10000;
    for (int i = 0; i < PASOS; i++) posicion = posicion + 0.05 / 128;
    printf("double: %.9f m\n", posicion);

    int32_t fija = 10000 * 65536;
    int32_t avance_fijo = 0.05 / 128 * 65536 + 0.5;
    for (int i = 0; i < PASOS; i++) fija = fija + avance_fijo;
    printf("coma fija: %.6f m, avanzando %d pasos cada vez\n", fija / 65536.0, avance_fijo);
}
