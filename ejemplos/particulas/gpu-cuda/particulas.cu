// Versión GPU en CUDA del modelo cerrado «P»: los cinco kernels de `particulas-en-gpu`
// (celdas, radix sort estable de CUB, reunir, inicios, fuerzas e integración en orden fijo).
// Con `--fmad=false` produce exactamente los mismos bits y la misma huella SHA-256 que C,
// C++ (P1–P9) y TypeScript. Con el valor por defecto (`--fmad=true`), nvcc contrae `a*b+c` en
// FMA y la huella deja de coincidir.
//
// Compilar (exacta): nvcc -std=c++20 -O3 -arch=sm_89 --fmad=false -Xcompiler "-O2 -ffp-contract=off" particulas.cu -o particulas_gpu
// Compilar (FMA):    nvcc -std=c++20 -O3 -arch=sm_89 --fmad=true  -Xcompiler "-O2 -ffp-contract=off" particulas.cu -o particulas_gpu_fma
#include <cub/cub.cuh>

#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>

#define COMPROBAR_CUDA(expr)                                                            \
    do {                                                                                \
        cudaError_t err_ = (expr);                                                      \
        if (err_ != cudaSuccess) {                                                      \
            std::fprintf(stderr, "CUDA %s (%s:%d)\n", cudaGetErrorString(err_), __FILE__, __LINE__); \
            std::exit(1);                                                               \
        }                                                                               \
    } while (0)

constexpr float DENSIDAD = 4.0f;
constexpr float RIGIDEZ = 64.0f;
constexpr float GRAVEDAD = 1.0f;
constexpr float DT = 1.0f / 128.0f;

static uint32_t mulberry32(uint32_t& s) {
    uint32_t z = (s += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}
static float uniforme(uint32_t& s) { return static_cast<float>(mulberry32(s) >> 8) / 16777216.0f; }

__host__ __device__ inline int celda_de(float x, float y, int n) {
    int ultima = n - 1;
    int cx = static_cast<int>(x), cy = static_cast<int>(y);
    if (cx < 0) cx = 0;
    if (cy < 0) cy = 0;
    if (cx > ultima) cx = ultima;
    if (cy > ultima) cy = ultima;
    return cy * n + cx;
}

// region: kernels
__global__ void k_celdas(int n, int n_celdas, const float* x, const float* y, int* clave, int* indice) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        clave[i] = celda_de(x[i], y[i], n_celdas);
        indice[i] = i;
    }
}

__global__ void k_reunir(
    int n,
    const int* orden,
    const uint32_t* id,
    const float* x,
    const float* y,
    const float* vx,
    const float* vy,
    uint32_t* id2,
    float* x2,
    float* y2,
    float* vx2,
    float* vy2
) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        int o = orden[i];
        id2[i] = id[o];
        x2[i] = x[o];
        y2[i] = y[o];
        vx2[i] = vx[o];
        vy2[i] = vy[o];
    }
}

__global__ void k_inicios(int n, int total_celdas, const int* clave_ord, int* inicio) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i > n) return;
    int a = (i == 0) ? -1 : clave_ord[i - 1];
    int b = (i == n) ? total_celdas : clave_ord[i];
    for (int c = a + 1; c <= b; ++c) inicio[c] = i;
}

__global__ void k_fuerza_e_integrar(
    int n,
    int n_celdas,
    float lado,
    float dos_lado,
    const uint32_t* id2,
    const float* x2,
    const float* y2,
    const float* vx2,
    const float* vy2,
    const int* inicio,
    uint32_t* id,
    float* x,
    float* y,
    float* vx,
    float* vy
) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= n) return;
    float xi = x2[i], yi = y2[i];
    int c = celda_de(xi, yi, n_celdas);
    int cx = c % n_celdas, cy = c / n_celdas;
    float fxi = 0.0f, fyi = 0.0f;

    for (int dy = -1; dy <= 1; ++dy) {
        int vy_c = cy + dy;
        if (vy_c < 0 || vy_c >= n_celdas) continue;
        for (int dx = -1; dx <= 1; ++dx) {
            int vx_c = cx + dx;
            if (vx_c < 0 || vx_c >= n_celdas) continue;
            int v = vy_c * n_celdas + vx_c;
            for (int j = inicio[v]; j < inicio[v + 1]; ++j) {
                if (j == i) continue;
                float ddx = xi - x2[j];
                float ddy = yi - y2[j];
                float r2 = ddx * ddx + ddy * ddy;
                if (r2 < 1.0f) {
                    float w = 1.0f - r2;
                    float f = (RIGIDEZ * w) * w;
                    fxi = fxi + f * ddx;
                    fyi = fyi + f * ddy;
                }
            }
        }
    }

    float vxi = vx2[i] + fxi * DT;
    float vyi = vy2[i] + (fyi - GRAVEDAD) * DT;
    float px = xi + vxi * DT;
    float py = yi + vyi * DT;
    if (px < 0.0f) { px = -px; vxi = -vxi; }
    if (px > lado) { px = dos_lado - px; vxi = -vxi; }
    if (py < 0.0f) { py = -py; vyi = -vyi; }
    if (py > lado) { py = dos_lado - py; vyi = -vyi; }

    id[i] = id2[i];
    x[i] = px;
    y[i] = py;
    vx[i] = vxi;
    vy[i] = vyi;
}
// endregion

int main(int argc, char** argv) {
    if (argc < 4) {
        std::fprintf(stderr, "uso: %s CUANTAS PASOS SEMILLA [--medir REPS]\n", argv[0]);
        return 2;
    }
    int n = std::atoi(argv[1]);
    int pasos = std::atoi(argv[2]);
    uint32_t semilla = static_cast<uint32_t>(std::strtoul(argv[3], nullptr, 10));
    bool medir = argc >= 5 && std::strcmp(argv[4], "--medir") == 0;
    int reps = medir && argc >= 6 ? std::atoi(argv[5]) : 5;

    float lado = std::sqrt(static_cast<float>(n) / DENSIDAD);
    float dos_lado = lado + lado;
    int n_celdas = static_cast<int>(lado) > 0 ? static_cast<int>(lado) : 1;
    int total_celdas = n_celdas * n_celdas;
    size_t sz = static_cast<size_t>(n);

    std::vector<uint32_t> h_id(sz);
    std::vector<float> h_x(sz), h_y(sz), h_vx(sz), h_vy(sz);
    auto llenar = [&]() {
        uint32_t s = semilla;
        for (size_t i = 0; i < sz; ++i) {
            h_id[i] = static_cast<uint32_t>(i);
            h_x[i] = uniforme(s) * lado;
            h_y[i] = uniforme(s) * lado;
            h_vx[i] = uniforme(s) - 0.5f;
            h_vy[i] = uniforme(s) - 0.5f;
        }
    };
    llenar();

    uint32_t *d_id = nullptr, *d_id2 = nullptr;
    float *d_x = nullptr, *d_y = nullptr, *d_vx = nullptr, *d_vy = nullptr;
    float *d_x2 = nullptr, *d_y2 = nullptr, *d_vx2 = nullptr, *d_vy2 = nullptr;
    int *d_clave = nullptr, *d_clave_o = nullptr, *d_ind = nullptr, *d_ind_o = nullptr, *d_inicio = nullptr;

    COMPROBAR_CUDA(cudaMalloc(&d_id, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_id2, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_x, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_y, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_vx, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_vy, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_x2, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_y2, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_vx2, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_vy2, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_clave, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_clave_o, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_ind, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_ind_o, sz * 4));
    COMPROBAR_CUDA(cudaMalloc(&d_inicio, static_cast<size_t>(total_celdas + 1) * 4));

    int bits = 1;
    while ((1 << bits) < total_celdas) ++bits;
    size_t tam_tmp = 0;
    COMPROBAR_CUDA(cub::DeviceRadixSort::SortPairs(nullptr, tam_tmp, d_clave, d_clave_o, d_ind, d_ind_o, n, 0, bits));
    void* d_tmp = nullptr;
    COMPROBAR_CUDA(cudaMalloc(&d_tmp, tam_tmp));

    constexpr int B = 256;
    int G = (n + B - 1) / B;
    int G_ini = (n + 1 + B - 1) / B;

    auto subir = [&]() {
        COMPROBAR_CUDA(cudaMemcpy(d_id, h_id.data(), sz * 4, cudaMemcpyHostToDevice));
        COMPROBAR_CUDA(cudaMemcpy(d_x, h_x.data(), sz * 4, cudaMemcpyHostToDevice));
        COMPROBAR_CUDA(cudaMemcpy(d_y, h_y.data(), sz * 4, cudaMemcpyHostToDevice));
        COMPROBAR_CUDA(cudaMemcpy(d_vx, h_vx.data(), sz * 4, cudaMemcpyHostToDevice));
        COMPROBAR_CUDA(cudaMemcpy(d_vy, h_vy.data(), sz * 4, cudaMemcpyHostToDevice));
    };
    auto bajar = [&]() {
        COMPROBAR_CUDA(cudaMemcpy(h_id.data(), d_id, sz * 4, cudaMemcpyDeviceToHost));
        COMPROBAR_CUDA(cudaMemcpy(h_x.data(), d_x, sz * 4, cudaMemcpyDeviceToHost));
        COMPROBAR_CUDA(cudaMemcpy(h_y.data(), d_y, sz * 4, cudaMemcpyDeviceToHost));
        COMPROBAR_CUDA(cudaMemcpy(h_vx.data(), d_vx, sz * 4, cudaMemcpyDeviceToHost));
        COMPROBAR_CUDA(cudaMemcpy(h_vy.data(), d_vy, sz * 4, cudaMemcpyDeviceToHost));
    };
    auto paso_gpu = [&]() {
        k_celdas<<<G, B>>>(n, n_celdas, d_x, d_y, d_clave, d_ind);
        COMPROBAR_CUDA(cub::DeviceRadixSort::SortPairs(d_tmp, tam_tmp, d_clave, d_clave_o, d_ind, d_ind_o, n, 0, bits));
        k_reunir<<<G, B>>>(n, d_ind_o, d_id, d_x, d_y, d_vx, d_vy, d_id2, d_x2, d_y2, d_vx2, d_vy2);
        k_inicios<<<G_ini, B>>>(n, total_celdas, d_clave_o, d_inicio);
        k_fuerza_e_integrar<<<G, B>>>(n, n_celdas, lado, dos_lado, d_id2, d_x2, d_y2, d_vx2, d_vy2, d_inicio, d_id, d_x, d_y, d_vx, d_vy);
    };

    if (!medir) {
        subir();
        for (int k = 0; k < pasos; ++k) paso_gpu();
        COMPROBAR_CUDA(cudaDeviceSynchronize());
        bajar();

        std::vector<int> por_id(sz);
        for (int i = 0; i < n; ++i) por_id[h_id[static_cast<size_t>(i)]] = i;
        for (int k = 0; k < n; ++k) {
            size_t i = static_cast<size_t>(por_id[static_cast<size_t>(k)]);
            uint32_t bx, by, bvx, bvy;
            std::memcpy(&bx, &h_x[i], 4); std::memcpy(&by, &h_y[i], 4);
            std::memcpy(&bvx, &h_vx[i], 4); std::memcpy(&bvy, &h_vy[i], 4);
            std::printf("%u %08x %08x %08x %08x\n", h_id[i], bx, by, bvx, bvy);
        }
    } else {
        // Calentar contexto CUDA y páginas del dispositivo.
        subir();
        for (int k = 0; k < 3; ++k) paso_gpu();
        COMPROBAR_CUDA(cudaDeviceSynchronize());

        cudaEvent_t ev_a, ev_b;
        COMPROBAR_CUDA(cudaEventCreate(&ev_a));
        COMPROBAR_CUDA(cudaEventCreate(&ev_b));

        for (int r = 0; r < reps; ++r) {
            llenar();
            auto t0 = std::chrono::steady_clock::now();
            subir();
            COMPROBAR_CUDA(cudaDeviceSynchronize());
            auto t1 = std::chrono::steady_clock::now();
            for (int k = 0; k < pasos; ++k) paso_gpu();
            COMPROBAR_CUDA(cudaDeviceSynchronize());
            auto t2 = std::chrono::steady_clock::now();
            bajar();
            auto t3 = std::chrono::steady_clock::now();

            double ms_subir = std::chrono::duration<double, std::milli>(t1 - t0).count();
            double ms_pasos = std::chrono::duration<double, std::milli>(t2 - t1).count();
            double ms_bajar = std::chrono::duration<double, std::milli>(t3 - t2).count();
            double ns_pp = (ms_pasos * 1e6) / (static_cast<double>(n) * pasos);
            std::printf("rep=%d ns_pp=%.3f ms_paso=%.4f ms_subir=%.3f ms_bajar=%.3f ms_total=%.3f\n",
                        r, ns_pp, ms_pasos / pasos, ms_subir, ms_bajar, ms_subir + ms_pasos + ms_bajar);
        }

        // Bajando posiciones x e y en cada paso (como para dibujar en CPU).
        llenar();
        subir();
        COMPROBAR_CUDA(cudaDeviceSynchronize());
        auto tc0 = std::chrono::steady_clock::now();
        for (int k = 0; k < pasos; ++k) {
            paso_gpu();
            COMPROBAR_CUDA(cudaMemcpy(h_x.data(), d_x, sz * 4, cudaMemcpyDeviceToHost));
            COMPROBAR_CUDA(cudaMemcpy(h_y.data(), d_y, sz * 4, cudaMemcpyDeviceToHost));
        }
        double ms_dibujo = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - tc0).count() / pasos;

        auto mide_ev = [&](auto fn) {
            float ms = 0.0f;
            COMPROBAR_CUDA(cudaEventRecord(ev_a));
            for (int k = 0; k < 20; ++k) fn();
            COMPROBAR_CUDA(cudaEventRecord(ev_b));
            COMPROBAR_CUDA(cudaEventSynchronize(ev_b));
            COMPROBAR_CUDA(cudaEventElapsedTime(&ms, ev_a, ev_b));
            return ms / 20.0f;
        };
        float t_c = mide_ev([&]() { k_celdas<<<G, B>>>(n, n_celdas, d_x, d_y, d_clave, d_ind); });
        float t_o = mide_ev([&]() { (void)cub::DeviceRadixSort::SortPairs(d_tmp, tam_tmp, d_clave, d_clave_o, d_ind, d_ind_o, n, 0, bits); });
        float t_r = mide_ev([&]() { k_reunir<<<G, B>>>(n, d_ind_o, d_id, d_x, d_y, d_vx, d_vy, d_id2, d_x2, d_y2, d_vx2, d_vy2); });
        float t_i = mide_ev([&]() { k_inicios<<<G_ini, B>>>(n, total_celdas, d_clave_o, d_inicio); });
        float t_f = mide_ev([&]() { k_fuerza_e_integrar<<<G, B>>>(n, n_celdas, lado, dos_lado, d_id2, d_x2, d_y2, d_vx2, d_vy2, d_inicio, d_id, d_x, d_y, d_vx, d_vy); });
        std::printf("desglose_ms celdas=%.4f ordenar=%.4f reunir=%.4f inicios=%.4f fuerzas=%.4f bajando_xy=%.4f\n",
                    t_c, t_o, t_r, t_i, t_f, ms_dibujo);
        cudaEventDestroy(ev_a);
        cudaEventDestroy(ev_b);
    }

    cudaFree(d_tmp);
    cudaFree(d_inicio); cudaFree(d_ind_o); cudaFree(d_ind); cudaFree(d_clave_o); cudaFree(d_clave);
    cudaFree(d_vy2); cudaFree(d_vx2); cudaFree(d_y2); cudaFree(d_x2);
    cudaFree(d_vy); cudaFree(d_vx); cudaFree(d_y); cudaFree(d_x);
    cudaFree(d_id2); cudaFree(d_id);
    return 0;
}
