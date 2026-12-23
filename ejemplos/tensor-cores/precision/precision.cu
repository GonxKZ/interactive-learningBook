#include <cublasLt.h>
#include <cublas_v2.h>
#include <cuda_bf16.h>
#include <cuda_fp16.h>
#include <cuda_fp8.h>

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <functional>
#include <random>
#include <vector>

constexpr int N = 4096;
constexpr size_t NUMEROS = size_t(N) * N;

float a_tf32(float x) {  // se queda con 10 bits de mantisa, como hace cuBLAS al convertir
    int e;
    const float m = std::frexp(x, &e);
    return std::ldexp(std::nearbyint(std::ldexp(m, 11)), e - 11);
}

struct Operandos {
    std::vector<float> a, b;  // por filas
};
struct Referencia {
    std::vector<double> valor;
    double tipico = 0;  // media cuadrática de los resultados
};

template <typename T>
T *en_la_gpu(const std::vector<float> &de, bool traspuesta = false) {
    std::vector<T> h(NUMEROS);
    for (size_t i = 0; i < NUMEROS; i++) h[i] = static_cast<T>(de[traspuesta ? i % N * N + i / N : i]);
    T *gpu;
    cudaMalloc(&gpu, NUMEROS * sizeof(T));
    cudaMemcpy(gpu, h.data(), NUMEROS * sizeof(T), cudaMemcpyHostToDevice);
    return gpu;
}

template <typename T>
std::vector<float> redondear(std::vector<float> v) {
    for (float &x : v) x = static_cast<float>(static_cast<T>(x));
    return v;
}

int main() {
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    cublasLtHandle_t lt;
    cublasLtCreate(&lt);
    void *C;
    cudaMalloc(&C, NUMEROS * 4);
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    const float uno = 1, cero = 0;
    const half uno_16 = __float2half(1), cero_16 = __float2half(0);

    for (const bool con_signo : {true, false}) {
        std::mt19937 azar(1);
        std::uniform_real_distribution<float> entre(con_signo ? -1 : 0, 1);
        Operandos o{std::vector<float>(NUMEROS), std::vector<float>(NUMEROS)};
        for (auto *v : {&o.a, &o.b})
            for (float &x : *v) x = entre(azar);
        std::vector<int> donde(1000);
        for (int &d : donde) d = azar() % NUMEROS;
        // region: referencia
        auto en_double = [&](const Operandos &x) {
            Referencia r;
            for (int d : donde) {
                double suma = 0;
                for (int k = 0; k < N; k++) suma += double(x.a[d / N * size_t(N) + k]) * x.b[k * size_t(N) + d % N];
                r.valor.push_back(suma);
                r.tipico += suma * suma / donde.size();
            }
            r.tipico = std::sqrt(r.tipico);
            return r;
        };
        // endregion
        const Referencia de_los_float = en_double(o);
        auto probar = [&](const char *nombre, const Operandos &redondeados, bool sale_en_16, bool por_columnas,
                          const std::function<cublasStatus_t()> &lanzar) {
            cudaMemset(C, 0xff, NUMEROS * 4);
            float ms = 1e9f;
            using reloj = std::chrono::steady_clock;  // dos segundos, para que suba la frecuencia
            for (const auto fin = reloj::now() + std::chrono::seconds(2); reloj::now() < fin;) {
                cudaEventRecord(antes);
                const cublasStatus_t estado = lanzar();
                cudaEventRecord(despues);
                cudaEventSynchronize(despues);
                if (estado != CUBLAS_STATUS_SUCCESS) return void(std::printf("%s: %d\n", nombre, estado));
                float t;
                cudaEventElapsedTime(&t, antes, despues);
                ms = std::min(ms, t);
            }
            std::vector<float> c(NUMEROS);
            std::vector<half> c_16(NUMEROS);
            if (sale_en_16) {
                cudaMemcpy(c_16.data(), C, NUMEROS * 2, cudaMemcpyDeviceToHost);
                for (size_t i = 0; i < NUMEROS; i++) c[i] = __half2float(c_16[i]);
            } else {
                cudaMemcpy(c.data(), C, NUMEROS * 4, cudaMemcpyDeviceToHost);
            }
            auto error = [&](const Referencia &r) {
                double peor = 0;
                for (size_t i = 0; i < donde.size(); i++) {
                    const size_t d = donde[i];
                    peor = std::max(peor, std::abs(c[por_columnas ? d % N * N + d / N : d] - r.valor[i]));
                }
                return peor / r.tipico;
            };
            std::printf("%-20s %6.1f %8.0f %12.1e %14.1e\n", nombre, ms, 2e-9 * N * NUMEROS / ms, error(de_los_float),
                        error(en_double(redondeados)));
        };

        std::printf("\nnúmeros entre %d y 1%17s %27s\n", con_signo ? -1 : 0, "", "error, por culpa de");
        std::printf("%-20s %6s %8s %12s %14s\n", "", "ms", "TFLOP/s", "todo", "sumar y nada más");
        float *A = en_la_gpu<float>(o.a), *B = en_la_gpu<float>(o.b);
        auto en_float = [&] {
            return cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno, B, N, A, N, &cero, (float *)C, N);
        };
        probar("FP32", o, false, false, en_float);
        Operandos tf32 = o;
        for (auto *v : {&tf32.a, &tf32.b})
            for (float &x : *v) x = a_tf32(x);
        cublasSetMathMode(cublas, CUBLAS_TF32_TENSOR_OP_MATH);
        probar("TF32, suma en FP32", tf32, false, false, en_float);
        cublasSetMathMode(cublas, CUBLAS_DEFAULT_MATH);

        // region: gemmex
        auto con_tipos = [&](cudaDataType de_ab, const void *a, const void *b, cublasComputeType_t calculo) {
            const bool todo_en_16 = calculo == CUBLAS_COMPUTE_16F;
            const void *alfa = todo_en_16 ? static_cast<const void *>(&uno_16) : &uno;
            const void *beta = todo_en_16 ? static_cast<const void *>(&cero_16) : &cero;
            return cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, alfa, b, de_ab, N, a, de_ab, N, beta, C,
                                todo_en_16 ? CUDA_R_16F : CUDA_R_32F, N, calculo, CUBLAS_GEMM_DEFAULT);
        };
        // endregion
        auto *a_bf = en_la_gpu<__nv_bfloat16>(o.a), *b_bf = en_la_gpu<__nv_bfloat16>(o.b);
        probar("BF16, suma en FP32", {redondear<__nv_bfloat16>(o.a), redondear<__nv_bfloat16>(o.b)}, false, false,
               [&] { return con_tipos(CUDA_R_16BF, a_bf, b_bf, CUBLAS_COMPUTE_32F); });
        auto *a_16 = en_la_gpu<half>(o.a), *b_16 = en_la_gpu<half>(o.b);
        const Operandos fp16{redondear<half>(o.a), redondear<half>(o.b)};
        probar("FP16, suma en FP32", fp16, false, false,
               [&] { return con_tipos(CUDA_R_16F, a_16, b_16, CUBLAS_COMPUTE_32F); });
        probar("FP16, suma en FP16", fp16, true, false,
               [&] { return con_tipos(CUDA_R_16F, a_16, b_16, CUBLAS_COMPUTE_16F); });

        // Con FP8 hay que usar cuBLASLt, que pide A traspuesta y B sin trasponer.
        auto *a_8 = en_la_gpu<__nv_fp8_e4m3>(o.a), *b_8 = en_la_gpu<__nv_fp8_e4m3>(o.b, true);
        cublasLtMatmulDesc_t que;
        cublasLtMatmulDescCreate(&que, CUBLAS_COMPUTE_32F, CUDA_R_32F);
        const cublasOperation_t traspuesta = CUBLAS_OP_T;
        cublasLtMatmulDescSetAttribute(que, CUBLASLT_MATMUL_DESC_TRANSA, &traspuesta, sizeof(traspuesta));
        cublasLtMatrixLayout_t forma_ab, forma_c;
        cublasLtMatrixLayoutCreate(&forma_ab, CUDA_R_8F_E4M3, N, N, N);
        cublasLtMatrixLayoutCreate(&forma_c, CUDA_R_16F, N, N, N);
        cublasLtMatmulPreference_t gustos;
        cublasLtMatmulPreferenceCreate(&gustos);
        cublasLtMatmulHeuristicResult_t elegido;
        int cuantos = 0;
        cublasLtMatmulAlgoGetHeuristic(lt, que, forma_ab, forma_ab, forma_c, forma_c, gustos, 1, &elegido, &cuantos);
        if (cuantos == 0) return std::puts("no hay kernel de FP8"), 1;
        probar("FP8, sale en FP16", {redondear<__nv_fp8_e4m3>(o.a), redondear<__nv_fp8_e4m3>(o.b)}, true, true, [&] {
            return cublasLtMatmul(lt, que, &uno, a_8, forma_ab, b_8, forma_ab, &cero, C, forma_c, C, forma_c,
                                  &elegido.algo, nullptr, 0, nullptr);
        });
        const auto soltar = [](auto *...punteros) { (cudaFree(punteros), ...); };
        soltar(A, B, a_bf, b_bf, a_16, b_16, a_8, b_8);
    }
}
