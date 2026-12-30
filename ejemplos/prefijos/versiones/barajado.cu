#include "bloque.h"
#include "tesela.h"

// region: kernel
__global__ void barajado(const int *datos, int *salida) {
    __shared__ int warps[32];
    int i = blockIdx.x * TESELA + threadIdx.x;
    salida[i] = prefijos_del_bloque(datos[i], warps);
}
// endregion
