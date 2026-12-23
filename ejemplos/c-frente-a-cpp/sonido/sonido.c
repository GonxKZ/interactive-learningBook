#include "sonido.h"

void mezclar(int cuantas, float *RESTRINGE destino,
             const float *RESTRINGE origen) {
    for (int i = 0; i < cuantas; i++) destino[i] += origen[i];
}

const char *nombre_de_onda(onda cual) {
    return cual == ONDA_CUADRADA ? "cuadrada" : "triangular";
}
