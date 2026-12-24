#include "pruebas.cu"

__global__ void aviso_uno(int *m, int *visto, int v) { Aviso::uno<Nada>(m[0], m[32], visto, v); }
__global__ void aviso_otro(int *m, int *visto, int v) { Aviso::otro<Nada>(m[0], m[32], visto, v); }
__global__ void adelanto_uno(int *m, int *visto, int v) { Adelanto::uno<Nada>(m[0], m[32], visto, v); }
