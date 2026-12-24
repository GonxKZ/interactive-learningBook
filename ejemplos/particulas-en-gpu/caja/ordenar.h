// La ordenación va en su propio archivo, porque CUB tarda en compilar más que todo lo demás junto.
#pragma once
#include <cstddef>

#include <cuda_runtime.h>

/** Con `memoria` nula no ordena: escribe en `bytes` cuánta necesita. */
cudaError_t por_celda(char *memoria, std::size_t &bytes, const int *celda, int *celda_en_orden,
                      const int *quien, int *quien_en_orden, int n, int bits, cudaStream_t cola);
