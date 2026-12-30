#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <random>
#include <vector>

#include "con-tensor-cores.cu"
#include "entera.cu"
#include "sencilla.cu"

// El intento más corto en un segundo. Antes de contar, otro medio segundo para que la GPU coja velocidad.
double ms(const std::function<void()> &f) {
    using reloj = std::chrono::steady_clock;
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    float menor = 1e9f, este;
    const auto empieza = reloj::now();
    for (int vez = 0;; ++vez) {
        const std::chrono::duration<double> van = reloj::now() - empieza;
        if (van.count() > 1.5 && vez > 3) break;
        cudaEventRecord(antes);
        f();
        cudaEventRecord(despues);
        cudaEventSynchronize(despues);
        cudaEventElapsedTime(&este, antes, despues);
        if (van.count() > 0.5 || vez > 0) menor = std::min(menor, este);
    }
    cudaEventDestroy(antes);
    cudaEventDestroy(despues);
    if (cudaGetLastError() != cudaSuccess) std::exit(1);
    return menor;
}

struct Datos {
    int n;
    std::vector<half> en_cpu;
    half *Q, *K, *V, *O, *S = nullptr;
    Datos(int n, bool con_matriz) : n(n), en_cpu(3 * std::size_t(n) * D) {
        std::mt19937 azar(3);
        std::normal_distribution<float> campana;
        for (half &x : en_cpu) x = __float2half(campana(azar));
        const std::size_t numeros = std::size_t(n) * D;
        cudaMalloc(&Q, 3 * numeros * sizeof(half));
        cudaMalloc(&O, numeros * sizeof(half));
        cudaMemcpy(Q, en_cpu.data(), en_cpu.size() * sizeof(half), cudaMemcpyHostToDevice);
        K = Q + numeros;
        V = K + numeros;
        if (!con_matriz) return;
        if (cudaMalloc(&S, std::size_t(n) * n * sizeof(half)) != cudaSuccess) S = nullptr, cudaGetLastError();
    }
    ~Datos() { cudaFree(Q), cudaFree(O), cudaFree(S); }

    // Lo que se separan 32 filas de la misma cuenta hecha en double, sobre el tamaño típico de los resultados.
    double error() const {
        std::vector<half> sale(std::size_t(n) * D);
        cudaMemcpy(sale.data(), O, sale.size() * sizeof(half), cudaMemcpyDeviceToHost);
        const half *q = en_cpu.data(), *k = q + sale.size(), *v = k + sale.size();
        double diferencia = 0, tamano = 0;
        for (int i = 0; i < 32; ++i) {
            const std::size_t fila = std::size_t(i) * (n / 32) + i;
            std::vector<double> peso(n), o(D);
            for (int j = 0; j < n; ++j) {
                const half *clave = &k[std::size_t(j) * D];
                for (int d = 0; d < D; ++d) peso[j] += double(__half2float(q[fila * D + d])) * __half2float(clave[d]);
                peso[j] /= std::sqrt(double(D));
            }
            const double mayor = *std::max_element(peso.begin(), peso.end());
            double suma = 0;
            for (double &x : peso) suma += x = std::exp(x - mayor);
            for (int j = 0; j < n; ++j)
                for (int d = 0; d < D; ++d) o[d] += peso[j] / suma * __half2float(v[std::size_t(j) * D + d]);
            for (int d = 0; d < D; ++d) {
                const double e = __half2float(sale[fila * D + d]) - o[d];
                diferencia += e * e;
                tamano += o[d] * o[d];
            }
        }
        return std::sqrt(diferencia / tamano);
    }
};

int main(int cuantos, char **que) {
    const float escala = 1 / std::sqrt(float(D));
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    auto entera = [&](const Datos &d) { return Entera{cublas, d.Q, d.K, d.V, d.S, d.O, d.n, escala}; };
    const char *paso = cuantos > 1 ? que[1] : "";

    if (!std::strcmp(paso, "pasos")) {
        std::printf("%6s %10s %10s %10s %10s %10s\n", "N", "matriz", "Q · Kt", "softmax", "S · V", "todo");
        std::printf("%6s %10s %10s %10s %10s %10s\n", "", "MiB", "ms", "ms", "ms", "ms");
        for (int n : {1024, 4096, 16384, 32768}) {
            const Datos d(n, true);
            const Entera e = entera(d);
            const double a = ms([&] { e.puntos(); }), b = ms([&] { e.softmax(); }), c = ms([&] { e.mezclar(); });
            std::printf("%6d %10zu %10.3f %10.3f %10.3f %10.3f\n", n, std::size_t(n) * n * sizeof(half) >> 20, a, b, c,
                        ms([&] { e.puntos(), e.softmax(), e.mezclar(); }));
        }
    }
    auto con = [&](const Datos &d, auto kernel, int consultas, int hilos) {
        return ms([&, kernel] { kernel<<<consultas, hilos>>>(d.Q, d.K, d.V, d.O, d.n, escala); });
    };
    if (!std::strcmp(paso, "fusionada")) {
        std::printf("%7s %18s %18s %12s\n", "N", "con la matriz, ms", "sencilla, ms", "error");
        for (int n : {1024, 4096, 16384, 32768, 65536}) {
            const Datos d(n, true);
            const Entera e = entera(d);
            if (d.S) std::printf("%7d %18.2f", n, ms([&] { e.puntos(), e.softmax(), e.mezclar(); }));
            else std::printf("%7d %18s", n, "no cabe");
            std::printf(" %18.2f", con(d, sencilla, n / 64, 64));
            std::printf(" %12.1e\n", d.error());
        }
    }
    if (!std::strcmp(paso, "tensor-cores")) {
        std::printf("%7s %22s %22s %12s\n", "N", "hojas sin mas", "hojas con XOR", "error");
        std::printf("%7s %11s %10s %11s %10s\n", "", "ms", "TFLOP/s", "ms", "TFLOP/s");
        for (int n : {1024, 4096, 16384, 65536, 131072}) {
            const Datos d(n, false);
            const double una = con(d, con_tensor_cores<SEGUIDO>, n / TESELA, HILOS);
            const double otra = con(d, con_tensor_cores<CON_XOR>, n / TESELA, HILOS), tera = 4e-9 * n * n * D;
            std::printf("%7d %11.3f %10.1f %11.3f %10.1f %12.1e\n", n, una, tera / una, otra, tera / otra, d.error());
        }
    }
    if (!std::strcmp(paso, "softmax")) {
        const Datos d(32768, false);
        const double todo = con(d, con_tensor_cores<CON_XOR>, d.n / TESELA, HILOS);
        const double sin_ella = con(d, con_tensor_cores<CON_XOR, false>, d.n / TESELA, HILOS);
        std::printf("con 32768 posiciones, las dos multiplicaciones y la softmax   %.2f ms\n", todo);
        std::printf("solo las dos multiplicaciones                                 %.2f ms\n", sin_ella);
    }
    if (!std::strcmp(paso, "cabezas")) {
        std::printf("%8s %8s %10s %10s\n", "cabezas", "bloques", "ms", "TFLOP/s");
        for (int cabezas : {1, 2, 4, 8, 16, 32}) {
            const Datos d(1024 * cabezas, false);
            const dim3 bloques(1024 / TESELA, cabezas);
            const auto kernel = con_tensor_cores<CON_XOR>;
            const double t = ms([&] { kernel<<<bloques, HILOS>>>(d.Q, d.K, d.V, d.O, 1024, escala); });
            const double tera = 4e-9 * 1024 * 1024 * D * cabezas;
            std::printf("%8d %8d %10.3f %10.1f\n", cabezas, bloques.x * bloques.y, t, tera / t);
        }
    }
}
