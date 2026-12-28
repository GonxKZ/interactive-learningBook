// Se compila aparte y cuFFT lo mete dentro de sus propios kernels.
#include <cufftXt.h>

// region: dentro
__device__ float leer(void *entra, unsigned long long i, void *, void *) {
    const float ventana = 0.5f - 0.5f * cospif(2.0f * i / (1 << 24));
    return static_cast<short *>(entra)[i] * ventana;
}

__device__ void guardar(void *sale, unsigned long long i, cufftComplex z,
                        void *, void *) {
    static_cast<float *>(sale)[i] = z.x * z.x + z.y * z.y;
}
// endregion
