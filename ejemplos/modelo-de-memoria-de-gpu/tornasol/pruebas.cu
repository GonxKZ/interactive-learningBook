#include <cuda/atomic>

namespace cu = cuda;
using Atomica = cu::atomic_ref<int, cu::thread_scope_device>;

// region: accesos
__device__ void pon(int &donde, int v) { Atomica(donde).store(v, cu::memory_order_relaxed); }
__device__ int mira(int &donde) { return Atomica(donde).load(cu::memory_order_relaxed); }
// endregion

struct Nada { static __device__ void valla() {} };
struct DeBloque {
    static __device__ void valla() { cu::atomic_thread_fence(cu::memory_order_acq_rel, cu::thread_scope_block); }
};
struct DeGpu {
    static __device__ void valla() { cu::atomic_thread_fence(cu::memory_order_acq_rel, cu::thread_scope_device); }
};
struct DeGpuSc {
    static __device__ void valla() { cu::atomic_thread_fence(cu::memory_order_seq_cst, cu::thread_scope_device); }
};

// `v` es el número de la vuelta. Lo que haya en la memoria antes de escribir es de la vuelta anterior.
// region: aviso
struct Aviso {
    template <class V> static __device__ void uno(int &dato, int &aviso, int *visto, int v) {
        pon(dato, v);
        V::valla();
        pon(aviso, v);
    }
    template <class V> static __device__ void otro(int &dato, int &aviso, int *visto, int v) {
        int primero = mira(aviso);
        V::valla();
        int segundo = mira(dato);
        visto[0] = primero, visto[1] = segundo;
    }
    /** Lo raro es ver el aviso nuevo y el dato viejo. */
    static __device__ bool raro(const int *visto, int v) { return visto[0] == v && visto[1] != v; }
};
// endregion

// region: cruce
struct Cruce {
    template <class V> static __device__ void uno(int &x, int &y, int *visto, int v) {
        pon(x, v);
        V::valla();
        visto[0] = mira(y);
    }
    template <class V> static __device__ void otro(int &x, int &y, int *visto, int v) {
        pon(y, v);
        V::valla();
        visto[1] = mira(x);
    }
    /** Lo raro es que ninguno de los dos vea lo del otro. */
    static __device__ bool raro(const int *visto, int v) { return visto[0] != v && visto[1] != v; }
};
// endregion

struct Adelanto {
    template <class V> static __device__ void uno(int &x, int &y, int *visto, int v) {
        int leido = mira(x);
        V::valla();
        pon(y, v);
        visto[0] = leido;
    }
    template <class V> static __device__ void otro(int &x, int &y, int *visto, int v) {
        int leido = mira(y);
        V::valla();
        pon(x, v);
        visto[1] = leido;
    }
    /** Lo raro es que los dos lean lo que el otro escribe después de leer. */
    static __device__ bool raro(const int *visto, int v) { return visto[0] == v && visto[1] == v; }
};

struct DosVeces {
    template <class V> static __device__ void uno(int &x, int &, int *, int v) { pon(x, v); }
    template <class V> static __device__ void otro(int &x, int &, int *visto, int v) {
        int primero = mira(x);
        V::valla();
        int segundo = mira(x);
        visto[0] = primero, visto[1] = segundo;
    }
    /** Lo raro es leer lo nuevo y después lo viejo. */
    static __device__ bool raro(const int *visto, int v) { return visto[0] == v && visto[1] != v; }
};

const int BLOQUES = 256, HILOS = 256, N = BLOQUES * HILOS, VUELTAS = 1000;

/** Dónde está cada variable. Cada una tiene una línea de caché para ella sola. */
struct Separadas {
    static __device__ int &x(int *m, unsigned i) { return m[i * 32]; }
    static __device__ int &y(int *m, unsigned i) { return m[(N + i * 1009 % N) * 32]; }
};
/** Las dos de cada pareja, en la misma línea. */
struct Juntas {
    static __device__ int &x(int *m, unsigned i) { return m[i * 32]; }
    static __device__ int &y(int *m, unsigned i) { return m[i * 32 + 16]; }
};

// region: kernel
/** Cada hilo hace de `uno` en una pareja y de `otro` en la de un hilo que está lejos. */
template <class Prueba, class Valla, class Sitio> __global__ void lanza(int *m, int *visto, int v) {
    unsigned yo = blockIdx.x * HILOS + threadIdx.x;
    unsigned lejos = (yo * 7919 + v * 40503u) % N;  // cambia en cada vuelta
    auto uno = [=] { Prueba::template uno<Valla>(Sitio::x(m, yo), Sitio::y(m, yo), visto + 2 * yo, v); };
    auto otro = [=] { Prueba::template otro<Valla>(Sitio::x(m, lejos), Sitio::y(m, lejos), visto + 2 * lejos, v); };
    if (yo % 2 == 0) uno(), otro();
    else otro(), uno();
}
// endregion

template <class Prueba> __global__ void cuenta(const int *visto, unsigned long long *raras, int v) {
    unsigned i = blockIdx.x * HILOS + threadIdx.x;
    if (Prueba::raro(visto + 2 * i, v)) atomicAdd(raras, 1ull);
}

template <class Prueba, class Valla, class Sitio = Separadas> unsigned long long raras() {
    int *m, *visto;
    unsigned long long *cuantas, resultado;
    size_t bytes = size_t(N) * 2 * 32 * 4;
    cudaMalloc(&m, bytes);
    cudaMalloc(&visto, N * 8);
    cudaMalloc(&cuantas, 8);
    cudaMemset(m, 0, bytes);
    cudaMemset(cuantas, 0, 8);
    for (int v = 1; v <= VUELTAS; ++v) {
        lanza<Prueba, Valla, Sitio><<<BLOQUES, HILOS>>>(m, visto, v);
        cuenta<Prueba><<<BLOQUES, HILOS>>>(visto, cuantas, v);
    }
    cudaMemcpy(&resultado, cuantas, 8, cudaMemcpyDeviceToHost);
    cudaFree(m);
    cudaFree(visto);
    cudaFree(cuantas);
    return resultado;
}
