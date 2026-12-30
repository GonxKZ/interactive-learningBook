#include "ordenar.h"

#include <cub/cub.cuh>

// region: ordenar
cudaError_t por_celda(char *memoria, std::size_t &bytes,
                      const int *celda, int *celda_en_orden,
                      const int *quien, int *quien_en_orden,
                      int n, int bits, cudaStream_t cola) {
    return cub::DeviceRadixSort::SortPairs(
        memoria, bytes, celda, celda_en_orden, quien, quien_en_orden,
        n, 0, bits, cola);
}
// endregion
