#include <stdint.h>
#include <stdio.h>

#include "ciclos.h"

long baja(int fondo, uint64_t camino); // en baja.c

int main(void) {
    static volatile long resultado;
    const uint64_t revuelto = 0x9e3779b97f4a7c15, alternado = 0x5555555555555555;
    const uint64_t caminos[] = {revuelto, alternado, 0};
    printf("ciclos por llamada     revuelto  por turnos  siempre el mismo\n");
    for (int fondo = 8; fondo <= 64; fondo += 8) {
        printf("%2d llamadas de fondo", fondo);
        for (int cual = 0; cual < 3; cual++) {
            double menor = 1e12;
            for (int vez = 0; vez < 20000; vez++) {
                double antes = nanosegundos();
                for (int i = 0; i < 20; i++)
                    resultado = baja(fondo, caminos[cual]);
                double tarda = nanosegundos() - antes;
                if (tarda < menor)
                    menor = tarda;
            }
            printf("%11.1f", menor / 20 / fondo / un_ciclo());
        }
        printf("\n");
    }
    return resultado == 1;
}
