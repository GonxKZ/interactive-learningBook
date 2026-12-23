#ifndef SONIDO_H
#define SONIDO_H

#ifdef __cplusplus
#define RESTRINGE __restrict
extern "C" {
#else
#define RESTRINGE restrict
#endif

typedef enum onda { ONDA_CUADRADA, ONDA_TRIANGULAR } onda;

void mezclar(int cuantas, float *RESTRINGE destino,
             const float *RESTRINGE origen);
const char *nombre_de_onda(onda cual);

#ifdef __cplusplus
}
#endif

#endif
