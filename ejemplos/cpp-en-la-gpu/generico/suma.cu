#include <concepts>

// region: suma
template <typename T>
concept Numero = std::integral<T> || std::floating_point<T>;

template <Numero T>
__global__ void suma(T *x, const T *y, int n) {
    int i = threadIdx.x;
    if (i < n) x[i] += y[i];
}
// endregion

struct Punto {
    float x, y;
};

void lanza(int *enteros, double *decimales, Punto *puntos) {
    suma<<<1, 256>>>(enteros, enteros, 256);
    suma<<<1, 256>>>(decimales, decimales, 256);
#ifdef CON_PUNTOS
    suma<<<1, 256>>>(puntos, puntos, 256);
#endif
}
