#include <stdio.h>

#include "ciclos.h"

void cadena(void); // SALTOS saltos seguidos y un ret

int main(void) {
    double menor = 1e12;
    for (int vez = 0; vez < 3000; vez++) {
        double antes = nanosegundos();
        cadena();
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    printf("%6d saltos: %4.1f ciclos cada uno\n", SALTOS, menor / SALTOS / un_ciclo());
}
