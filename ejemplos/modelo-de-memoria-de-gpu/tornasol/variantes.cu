#include "pruebas.cu"
#include <cstdio>

/** El mismo aviso, con las dos variables leídas y escritas como `volatile`. */
struct AvisoVolatile {
    template <class V> static __device__ void uno(volatile int &dato, volatile int &aviso, int *, int v) {
        dato = v;
        aviso = v;
    }
    template <class V> static __device__ void otro(volatile int &dato, volatile int &aviso, int *visto, int v) {
        int primero = aviso;
        int segundo = dato;
        visto[0] = primero, visto[1] = segundo;
    }
    static __device__ bool raro(const int *visto, int v) { return Aviso::raro(visto, v); }
};

// region: apuntando
/** El adelanto, pero cada hilo apunta lo que ha leído antes de escribir lo suyo. */
struct AdelantoApuntando {
    template <class V> static __device__ void uno(int &x, int &y, int *visto, int v) {
        visto[0] = mira(x);
        pon(y, v);
    }
    template <class V> static __device__ void otro(int &x, int &y, int *visto, int v) {
        visto[1] = mira(y);
        pon(x, v);
    }
    static __device__ bool raro(const int *visto, int v) { return Adelanto::raro(visto, v); }
};
// endregion

int main() {
    std::printf("veces que sale lo raro sin vallas, de %d\n\n", N * VUELTAS);
    std::printf("%-28s%8llu\n", "aviso", raras<Aviso, Nada>());
    std::printf("%-28s%8llu\n", "aviso, con volatile", raras<AvisoVolatile, Nada>());
    std::printf("%-28s%8llu\n", "adelanto", raras<Adelanto, Nada>());
    std::printf("%-28s%8llu\n", "adelanto, apuntando antes", raras<AdelantoApuntando, Nada>());
}
