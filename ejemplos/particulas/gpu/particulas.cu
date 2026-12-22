// La caja en la GPU. Un hilo por partícula y cinco fases por paso: calcular la celda, ordenar por celda,
// reunir los datos en ese orden, buscar dónde empieza cada celda y, al final, sumar fuerzas y mover.
//
// Compilada con --fmad=false da los mismos bits que P1. Sin esa opción, nvcc junta a * b + c en una
// instrucción que redondea una sola vez, y los bits son otros. También cambian con -ftz=true o
// -use_fast_math, que convierten en cero los números denormales.
#include <cub/cub.cuh>

#include "comun.hpp"

static void comprobar(cudaError_t error) {
    if (error == cudaSuccess) return;
    std::fprintf(stderr, "CUDA: %s\n", cudaGetErrorString(error));
    std::exit(1);
}

// Un array en la memoria de la tarjeta. Se pide al construirlo y se libera al destruirlo.
template <class T>
class EnGpu {
    T* datos_ = nullptr;

public:
    explicit EnGpu(std::size_t cuantos) { comprobar(cudaMalloc(&datos_, cuantos * sizeof(T))); }
    EnGpu(const EnGpu&) = delete;
    EnGpu& operator=(const EnGpu&) = delete;
    ~EnGpu() { cudaFree(datos_); }
    operator T*() const { return datos_; }
};

// region: columnas
// Un array por campo, como en P3. A los kernels solo les llegan los punteros.
struct Columnas {
    std::uint32_t* id;
    float *x, *y, *vx, *vy;
};

struct Particulas {
    EnGpu<std::uint32_t> id;
    EnGpu<float> x, y, vx, vy;
    explicit Particulas(std::size_t n) : id(n), x(n), y(n), vx(n), vy(n) {}
    Columnas columnas() const { return {id, x, y, vx, vy}; }
};
// endregion

__device__ int este_hilo() { return blockIdx.x * blockDim.x + threadIdx.x; }

__device__ int celda_de(float x, float y, int por_lado) {
    int cx = max(0, min(por_lado - 1, static_cast<int>(x)));
    int cy = max(0, min(por_lado - 1, static_cast<int>(y)));
    return cy * por_lado + cx;
}

// region: celdas
__global__ void calcular_celdas(int n, int por_lado, Columnas p, int* celda, int* quien) {
    int i = este_hilo();
    if (i >= n) return;
    celda[i] = celda_de(p.x[i], p.y[i], por_lado);
    quien[i] = i;
}
// endregion

// region: reunir
// Después de ordenar, quien[i] dice qué partícula va en el sitio i. El hilo i va a buscarla.
__global__ void reunir(int n, const int* quien, Columnas de, Columnas a) {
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
// Una celda empieza donde cambia el número de celda. El hilo que ve el cambio apunta también las celdas
// vacías que haya en medio, y el hilo n, que está detrás de la última partícula, las que queden.
__global__ void buscar_inicios(int n, int celdas, const int* celda, int* inicio) {
    int i = este_hilo();
    if (i > n) return;
    int anterior = i == 0 ? -1 : celda[i - 1];
    int esta = i == n ? celdas : celda[i];
    for (int c = anterior + 1; c <= esta; ++c) inicio[c] = i;
}
// endregion

__device__ void rebotar_en_gpu(float& x, float& v, float lado) {
    if (x < 0.0f) {
        x = -x;
        v = -v;
    }
    if (x > lado) {
        x = (lado + lado) - x;
        v = -v;
    }
}

// region: fuerzas
// Las nueve celdas y las vecinas de cada una, en el mismo orden que en la CPU.
__global__ void sumar_y_mover(int n, int por_lado, float lado, const int* inicio, Columnas de, Columnas a) {
    int i = este_hilo();
    if (i >= n) return;
    int celda = celda_de(de.x[i], de.y[i], por_lado);
    int cx = celda % por_lado, cy = celda / por_lado;
    float fx = 0.0f, fy = 0.0f;
    for (int y = max(0, cy - 1); y <= min(por_lado - 1, cy + 1); ++y)
        for (int x = max(0, cx - 1); x <= min(por_lado - 1, cx + 1); ++x)
            for (int j = inicio[y * por_lado + x]; j < inicio[y * por_lado + x + 1]; ++j) {
                if (j == i) continue;
                float dx = de.x[i] - de.x[j], dy = de.y[i] - de.y[j];
                float r2 = dx * dx + dy * dy;
                if (r2 < 1.0f) {
                    float w = 1.0f - r2;
                    float f = RIGIDEZ * w * w;
                    fx = fx + f * dx;
                    fy = fy + f * dy;
                }
            }

    float vx = de.vx[i] + fx * DT;
    float vy = de.vy[i] + (fy - GRAVEDAD) * DT;
    float x = de.x[i] + vx * DT;
    float y = de.y[i] + vy * DT;
    rebotar_en_gpu(x, vx, lado);
    rebotar_en_gpu(y, vy, lado);
    a.id[i] = de.id[i];
    a.x[i] = x;
    a.y[i] = y;
    a.vx[i] = vx;
    a.vy[i] = vy;
}
// endregion

template <class T>
static void subir(const EnGpu<T>& a, const std::vector<Movil>& todas, T Movil::* campo) {
    std::vector<T> columna;
    for (const Movil& p : todas) columna.push_back(p.*campo);
    comprobar(cudaMemcpy(a, columna.data(), columna.size() * sizeof(T), cudaMemcpyHostToDevice));
}

template <class T>
static std::vector<T> bajar(const EnGpu<T>& desde, std::size_t cuantos) {
    std::vector<T> a(cuantos);
    comprobar(cudaMemcpy(a.data(), desde, cuantos * sizeof(T), cudaMemcpyDeviceToHost));
    return a;
}

class Caja {
    int n_, por_lado_, celdas_;
    float lado_;
    Particulas p_, ordenadas_;
    EnGpu<int> celda_, celda_ordenada_, quien_, quien_ordenada_, inicio_;
    int bits_;  // los que hacen falta para escribir el número de cualquier celda
    std::size_t bytes_ = 0;
    EnGpu<char> para_ordenar_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int)
        : n_{static_cast<int>(todas.size())}, por_lado_{std::max(1, static_cast<int>(lado))},
          celdas_{por_lado_ * por_lado_}, lado_{lado}, p_(n_), ordenadas_(n_), celda_(n_), celda_ordenada_(n_),
          quien_(n_), quien_ordenada_(n_), inicio_(celdas_ + 1),
          bits_{std::bit_width(static_cast<unsigned>(celdas_))}, para_ordenar_(bytes_para_ordenar()) {
        subir(p_.id, todas, &Movil::id);
        subir(p_.x, todas, &Movil::x);
        subir(p_.y, todas, &Movil::y);
        subir(p_.vx, todas, &Movil::vx);
        subir(p_.vy, todas, &Movil::vy);
    }

    // region: avanzar
    void avanzar(int pasos) {
        constexpr int HILOS = 256;  // por bloque
        int bloques = (n_ + HILOS - 1) / HILOS;
        for (int k = 0; k < pasos; ++k) {
            calcular_celdas<<<bloques, HILOS>>>(n_, por_lado_, p_.columnas(), celda_, quien_);
            ordenar(para_ordenar_);
            reunir<<<bloques, HILOS>>>(n_, quien_ordenada_, p_.columnas(), ordenadas_.columnas());
            buscar_inicios<<<n_ / HILOS + 1, HILOS>>>(n_, celdas_, celda_ordenada_, inicio_);
            sumar_y_mover<<<bloques, HILOS>>>(n_, por_lado_, lado_, inicio_, ordenadas_.columnas(), p_.columnas());
        }
        comprobar(cudaDeviceSynchronize());
    }
    // endregion

    std::vector<Movil> moviles() const {
        auto id = bajar(p_.id, n_);
        auto x = bajar(p_.x, n_), y = bajar(p_.y, n_);
        auto vx = bajar(p_.vx, n_), vy = bajar(p_.vy, n_);
        std::vector<Movil> todas;
        for (int i = 0; i < n_; ++i) todas.push_back({id[i], x[i], y[i], vx[i], vy[i]});
        return todas;
    }

private:
    // region: ordenar
    // El radix sort de CUB es estable, así que las partículas de una celda conservan su orden, como en el
    // reparto de la CPU. Llamado sin memoria, solo dice cuánta necesita.
    void ordenar(char* memoria) {
        int *celdas = celda_, *celdas_en_orden = celda_ordenada_, *quien = quien_, *quien_en_orden = quien_ordenada_;
        comprobar(cub::DeviceRadixSort::SortPairs(memoria, bytes_, celdas, celdas_en_orden, quien, quien_en_orden, n_,
                                                  0, bits_));
    }
    // endregion

    std::size_t bytes_para_ordenar() {
        ordenar(nullptr);
        return bytes_;
    }
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
