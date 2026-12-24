// Los cinco kernels de un paso y la caja que los lanza, uno a uno para poder medirlos.
#pragma once
#include "modelo.h"
#include "ordenar.h"

inline void bien(cudaError_t error) {
    if (error == cudaSuccess) return;
    std::fprintf(stderr, "CUDA: %s\n", cudaGetErrorString(error));
    std::exit(1);
}

template <class T>
T *pedir(std::size_t cuantos) {
    T *sitio;
    bien(cudaMalloc(&sitio, cuantos * sizeof(T)));
    return sitio;
}

// region: columnas
/** Un array por campo. A los kernels solo les llegan los punteros. */
struct Columnas {
    std::uint32_t *id;
    float *x, *y, *vx, *vy;
};
// endregion

inline Columnas pedir_columnas(int n) {
    return {pedir<std::uint32_t>(n), pedir<float>(n), pedir<float>(n), pedir<float>(n), pedir<float>(n)};
}

__device__ inline int este_hilo() { return blockIdx.x * blockDim.x + threadIdx.x; }

__device__ inline int celda_de(float x, float y, int por_lado) {
    int cx = max(0, min(por_lado - 1, static_cast<int>(x)));
    int cy = max(0, min(por_lado - 1, static_cast<int>(y)));
    return cy * por_lado + cx;
}

// region: celdas
static __global__ void calcular_celdas(int n, int por_lado, Columnas p,
                                       int *celda, int *quien) {
    int i = este_hilo();
    if (i >= n) return;
    celda[i] = celda_de(p.x[i], p.y[i], por_lado);
    quien[i] = i;
}
// endregion

/** Lo mismo, dando las partículas de la última a la primera: como si la ordenación no fuera estable. */
static __global__ void calcular_celdas_al_reves(int n, int por_lado, Columnas p, int *celda, int *quien) {
    int i = este_hilo();
    if (i >= n) return;
    quien[i] = n - 1 - i;
    celda[i] = celda_de(p.x[quien[i]], p.y[quien[i]], por_lado);
}

// region: reunir
/** La partícula quien[i] va en el sitio i, y el hilo i la trae. */
static __global__ void reunir(int n, const int *quien,
                              Columnas de, Columnas a) {
    int i = este_hilo();
    if (i >= n) return;
    int j = quien[i];
    a.id[i] = de.id[j];
    a.x[i] = de.x[j];
    a.y[i] = de.y[j];
    a.vx[i] = de.vx[j];
    a.vy[i] = de.vy[j];
}
// endregion

// region: inicios
/** Una celda empieza donde cambia el número. Apunta también las vacías. */
static __global__ void buscar_inicios(int n, int celdas, const int *celda,
                                      int *inicio) {
    int i = este_hilo();
    if (i > n) return;
    int anterior = i == 0 ? -1 : celda[i - 1];
    int esta = i == n ? celdas : celda[i];
    for (int c = anterior + 1; c <= esta; ++c) inicio[c] = i;
}
// endregion

__device__ inline void rebotar(float &x, float &v, float lado) {
    if (x < 0.0f) {
        x = -x;
        v = -v;
    }
    if (x > lado) {
        x = (lado + lado) - x;
        v = -v;
    }
}

// region: empujar
/** Lo que la partícula j empuja a la i. Se suma sobre lo que i lleva. */
__device__ inline void empujar(Columnas p, int i, int j,
                               float &fx, float &fy) {
    float dx = p.x[i] - p.x[j], dy = p.y[i] - p.y[j];
    float r2 = dx * dx + dy * dy;
    if (r2 < 1.0f) {
        float w = 1.0f - r2;
        float f = RIGIDEZ * w * w;
        fx = fx + f * dx;
        fy = fy + f * dy;
    }
}
// endregion

// region: mover
__device__ inline void mover(int i, float fx, float fy, float lado,
                             Columnas de, Columnas a) {
    float vx = de.vx[i] + fx * DT;
    float vy = de.vy[i] + (fy - GRAVEDAD) * DT;
    float x = de.x[i] + vx * DT;
    float y = de.y[i] + vy * DT;
    rebotar(x, vx, lado);
    rebotar(y, vy, lado);
    a.id[i] = de.id[i];
    a.x[i] = x;
    a.y[i] = y;
    a.vx[i] = vx;
    a.vy[i] = vy;
}
// endregion

// region: fuerzas
/** Mira tres filas de tres celdas, en el mismo orden que la CPU. */
static __global__ void sumar_y_mover(int n, int por_lado, float lado,
                                     const int *inicio,
                                     Columnas de, Columnas a) {
    int i = este_hilo();
    if (i >= n) return;
    int celda = celda_de(de.x[i], de.y[i], por_lado);
    int cx = celda % por_lado, cy = celda / por_lado;
    int izquierda = max(0, cx - 1), derecha = min(por_lado - 1, cx + 1);
    float fx = 0.0f, fy = 0.0f;
    for (int y = max(0, cy - 1); y <= min(por_lado - 1, cy + 1); ++y) {
        int primera = inicio[y * por_lado + izquierda];
        int ultima = inicio[y * por_lado + derecha + 1];
        for (int j = primera; j < ultima; ++j)
            if (j != i) empujar(de, i, j, fx, fy);
    }
    mover(i, fx, fy, lado, de, a);
}
// endregion

struct Caja {
    static constexpr int HILOS = 256;
    int n, por_lado, celdas, bloques;
    float lado;
    Columnas p, ordenadas;
    int *celda, *celda_en_orden, *quien, *quien_en_orden, *inicio;
    std::size_t bytes = 0;
    char *para_ordenar = nullptr;
    cudaStream_t cola = nullptr;

    explicit Caja(const std::vector<Movil> &todas)
        : n(todas.size()), por_lado(std::max(1, static_cast<int>(lado_para(n)))), celdas(por_lado * por_lado),
          bloques((n + HILOS - 1) / HILOS), lado(lado_para(n)), p(pedir_columnas(n)),
          ordenadas(pedir_columnas(n)), celda(pedir<int>(n)), celda_en_orden(pedir<int>(n)),
          quien(pedir<int>(n)), quien_en_orden(pedir<int>(n)), inicio(pedir<int>(celdas + 1)) {
        ordenar();
        para_ordenar = pedir<char>(bytes);
        subir(todas);
    }

    void subir(const std::vector<Movil> &todas) {
        subir(p.id, todas, &Movil::id);
        subir(p.x, todas, &Movil::x);
        subir(p.y, todas, &Movil::y);
        subir(p.vx, todas, &Movil::vx);
        subir(p.vy, todas, &Movil::vy);
    }

    void ordenar() {
        int bits = std::bit_width(static_cast<unsigned>(celdas));
        bien(por_celda(para_ordenar, bytes, celda, celda_en_orden, quien, quien_en_orden, n, bits, cola));
    }

    bool al_reves = false;

    void numerar() {
        auto kernel = al_reves ? calcular_celdas_al_reves : calcular_celdas;
        kernel<<<bloques, HILOS, 0, cola>>>(n, por_lado, p, celda, quien);
    }

    // region: paso
    void ordenar_las_particulas() {
        numerar();
        ordenar();
        reunir<<<bloques, HILOS, 0, cola>>>(
            n, quien_en_orden, p, ordenadas);
        buscar_inicios<<<n / HILOS + 1, HILOS, 0, cola>>>(
            n, celdas, celda_en_orden, inicio);
    }

    void sumar() {
        sumar_y_mover<<<bloques, HILOS, 0, cola>>>(
            n, por_lado, lado, inicio, ordenadas, p);
    }

    void un_paso() {
        ordenar_las_particulas();
        sumar();
    }
    // endregion

    std::vector<Movil> bajar() const {
        std::vector<Movil> todas(n);
        bajar(p.id, todas, &Movil::id);
        bajar(p.x, todas, &Movil::x);
        bajar(p.y, todas, &Movil::y);
        bajar(p.vx, todas, &Movil::vx);
        bajar(p.vy, todas, &Movil::vy);
        return todas;
    }

private:
    template <class T>
    static void subir(T *a, const std::vector<Movil> &todas, T Movil::*campo) {
        std::vector<T> columna;
        for (const Movil &una : todas) columna.push_back(una.*campo);
        bien(cudaMemcpy(a, columna.data(), columna.size() * sizeof(T), cudaMemcpyHostToDevice));
    }

    template <class T>
    static void bajar(const T *de, std::vector<Movil> &todas, T Movil::*campo) {
        std::vector<T> columna(todas.size());
        bien(cudaMemcpy(columna.data(), de, columna.size() * sizeof(T), cudaMemcpyDeviceToHost));
        for (std::size_t i = 0; i < todas.size(); ++i) todas[i].*campo = columna[i];
    }
};
