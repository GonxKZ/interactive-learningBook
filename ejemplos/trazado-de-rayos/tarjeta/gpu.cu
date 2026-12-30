// El árbol en una GPU: hacerlo de una vez y recorrerlo de dos maneras.
#include <cstdio>
#include <cstring>

#include "morton.hpp"
#include "partir.hpp"

__device__ int comunes(const Clave* k, int n, int i, int j) {
    if (j < 0 || j >= n) return -1;
    const unsigned x = k[i].codigo ^ k[j].codigo;
    return x != 0 ? __clz(x) : 32 + __clz(i ^ j);
}
// Un hilo por nodo, y ninguno espera a otro.
__global__ void construye(const Clave* k, int n, Interno* nodos) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= n - 1) return;
    const auto c = [&](int j) { return comunes(k, n, i, j); };
    const int d = c(i + 1) > c(i - 1) ? 1 : -1, minimo = c(i - d);
    int lejos = 2, l = 0, s = 0;
    while (c(i + lejos * d) > minimo) lejos *= 2;
    for (int t = lejos / 2; t >= 1; t /= 2)
        if (c(i + (l + t) * d) > minimo) l += t;
    const int j = i + l * d, suyos = c(j);
    for (int t = l; t > 1;) {
        t = (t + 1) / 2;
        if (c(i + (s + t) * d) > suyos) s += t;
    }
    nodos[i] = {min(i, j), max(i, j), i + s * d + min(d, 0)};
}

struct NodoG {  // el mismo de antes, sin las funciones de la CPU
    float menor[3], mayor[3];
    unsigned otro;
    unsigned short cuantas;
    unsigned char eje, nada;
};
struct RayoG {
    float o[3], d[3];
};
struct TrianguloG {
    float a[3], b[3], c[3];
};

__device__ float cruza(const RayoG& r, const TrianguloG& t, float hasta) {
    float ab[3], ac[3], ao[3];
    for (int k = 0; k < 3; ++k) ab[k] = t.b[k] - t.a[k], ac[k] = t.c[k] - t.a[k], ao[k] = r.o[k] - t.a[k];
    const float px = r.d[1] * ac[2] - r.d[2] * ac[1], py = r.d[2] * ac[0] - r.d[0] * ac[2], pz = r.d[0] * ac[1] - r.d[1] * ac[0];
    const float det = ab[0] * px + ab[1] * py + ab[2] * pz;
    if (det == 0) return INFINITY;
    const float qx = ao[1] * ab[2] - ao[2] * ab[1], qy = ao[2] * ab[0] - ao[0] * ab[2], qz = ao[0] * ab[1] - ao[1] * ab[0];
    const float u = (ao[0] * px + ao[1] * py + ao[2] * pz) / det, v = (r.d[0] * qx + r.d[1] * qy + r.d[2] * qz) / det;
    const float d = (ac[0] * qx + ac[1] * qy + ac[2] * qz) / det;
    return u >= 0 && v >= 0 && u + v <= 1 && d > 0 && d < hasta ? d : INFINITY;
}

__device__ float traza(const NodoG* nodos, const unsigned* orden, const TrianguloG* e, const RayoG& r) {
    float inversa[3], hasta = INFINITY;
    bool atras[3];
    for (int k = 0; k < 3; ++k) inversa[k] = 1 / r.d[k], atras[k] = inversa[k] < 0;
    unsigned pendientes[64], i = 0;
    int n = 0;
    while (true) {
        const NodoG& nodo = nodos[i];
        float entra = 0, sale = hasta;
        for (int k = 0; k < 3; ++k) {
            const float a = (nodo.menor[k] - r.o[k]) * inversa[k], b = (nodo.mayor[k] - r.o[k]) * inversa[k];
            entra = fmaxf(entra, atras[k] ? b : a), sale = fminf(sale, (atras[k] ? a : b) * HOLGURA);
        }
        if (entra <= sale) {
            if (nodo.cuantas == 0) {
                const bool al_reves = atras[nodo.eje];
                pendientes[n++] = al_reves ? i + 1 : nodo.otro;
                i = al_reves ? nodo.otro : i + 1;
                continue;
            }
            for (unsigned k = 0; k < nodo.cuantas; ++k) hasta = fminf(hasta, cruza(r, e[orden[nodo.otro + k]], hasta));
        }
        if (n == 0) return hasta;
        i = pendientes[--n];
    }
}

struct Datos {
    const NodoG* nodos;
    const unsigned* orden;
    const TrianguloG* e;
    const RayoG* rayos;
    int cuantos;
    float* t;
};

// Un hilo por rayo. Repartirlos es cosa de la tarjeta.
__global__ void uno_por_rayo(Datos x) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < x.cuantos) x.t[i] = traza(x.nodos, x.orden, x.e, x.rayos[i]);
}

// region: persistentes
__device__ int siguiente;

// Los hilos justos para llenarla. Cada warp pide 32 rayos cuando acaba.
__global__ void persistentes(Datos x) {
    for (;;) {
        int desde = 0;
        if (threadIdx.x % 32 == 0) desde = atomicAdd(&siguiente, 32);
        desde = __shfl_sync(0xFFFFFFFF, desde, 0);  // el primero lo reparte
        if (desde >= x.cuantos) return;
        const int i = desde + threadIdx.x % 32;
        if (i < x.cuantos) x.t[i] = traza(x.nodos, x.orden, x.e, x.rayos[i]);
    }
}
// endregion

template <typename T, typename U>
T* sube(const std::vector<U>& v) {
    static_assert(sizeof(T) == sizeof(U));
    T* p = nullptr;
    cudaMalloc(&p, v.size() * sizeof(U));
    cudaMemcpy(p, v.data(), v.size() * sizeof(U), cudaMemcpyHostToDevice);
    return p;
}

template <typename Nucleo>
float mide(Nucleo nucleo) {  // en ms, la mejor de 24 tandas de 64 veces
    constexpr int VECES = 64;
    static int cero = 0;
    cudaEvent_t a, b;
    cudaEventCreate(&a), cudaEventCreate(&b);
    float mejor = INFINITY;
    for (int tanda = 0; tanda < 24; ++tanda) {
        cudaEventRecord(a);
        for (int i = 0; i < VECES; ++i) cudaMemcpyToSymbolAsync(siguiente, &cero, sizeof cero), nucleo();
        cudaEventRecord(b);
        cudaEventSynchronize(b);
        float ms = 0;
        cudaEventElapsedTime(&ms, a, b);
        mejor = std::min(mejor, ms / VECES);
    }
    return mejor;
}

int main() {
    const Escena e = claustro();
    const std::vector<Clave> k = claves(e);
    const int n = static_cast<int>(k.size());
    Interno* nodos = nullptr;
    cudaMalloc(&nodos, k.size() * sizeof(Interno));
    const Clave* kg = sube<Clave>(k);
    const float hacer = mide([&] { construye<<<(n + 254) / 256, 256>>>(kg, n, nodos); });
    std::vector<Interno> vuelta(k.size() - 1);
    cudaMemcpy(vuelta.data(), nodos, vuelta.size() * sizeof(Interno), cudaMemcpyDeviceToHost);
    int distintos = 0;
    for (int i = 0; i < n - 1; ++i) {
        const Interno x = interno(k, i);
        distintos += std::memcmp(&x, &vuelta[i], sizeof x) != 0;
    }
    printf("%d nodos en una llamada, %d distintos de los de la CPU\n", n - 1, distintos);
    cudaDeviceProp p;
    cudaGetDeviceProperties(&p, 0);
    printf("%s, %.2f ms\n", p.name, hacer);

    const Arbol a = Partidor{e}.a;
    const Rayos r = rayos(a, e, 1280, 720);
    const int hilos = p.multiProcessorCount * p.maxThreadsPerMultiProcessor;
    for (const auto& [nombre, grupo] : {std::pair{"camara", &r.camara}, std::pair{"rebote", &r.rebote}}) {
        std::vector<RayoG> rg;
        for (const Rayo& x : *grupo) rg.push_back({{x.origen.x, x.origen.y, x.origen.z}, {x.hacia.x, x.hacia.y, x.hacia.z}});
        std::vector<float> t(rg.size());
        const Datos d{sube<NodoG>(a.nodos), sube<unsigned>(a.orden), sube<TrianguloG>(e), sube<RayoG>(rg), static_cast<int>(rg.size()), sube<float>(t)};
        const float uno = mide([&] { uno_por_rayo<<<(d.cuantos + 127) / 128, 128>>>(d); });
        const float otro = mide([&] { persistentes<<<hilos / 128, 128>>>(d); });
        cudaMemcpy(t.data(), d.t, t.size() * 4, cudaMemcpyDeviceToHost);
        long mal = 0;
        for (std::size_t i = 0; i < t.size(); i += 97) {
            Cuenta c;
            const float bien = recorre(a, e, (*grupo)[i], c).t;
            mal += !(bien == t[i] || std::abs(bien - t[i]) < 1e-3F * bien);
        }
        const auto millones = [&](float ms) { return static_cast<double>(t.size()) / ms / 1000; };
        printf("%s: %zu rayos, %.0f millones por segundo, y con hilos persistentes %.0f (%ld mal)\n", nombre, t.size(), millones(uno), millones(otro), mal);
    }
}
