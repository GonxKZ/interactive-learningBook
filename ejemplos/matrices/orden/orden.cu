#include <algorithm>
#include <cstdio>
#include <vector>

constexpr int LADO = 128, HONDO = 8;

enum Orden { DISPERSOS, POR_FILAS, POR_CUADROS };

// region: tesela
__device__ int2 tesela(Orden orden, int bloque, int por_lado) {  // qué columna y qué fila de teselas
    if (orden == POR_FILAS) return {bloque % por_lado, bloque / por_lado};
    if (orden == DISPERSOS) return {(bloque + bloque / por_lado) % por_lado, bloque % por_lado};
    constexpr int CUADRO = 8;  // de 8 en 8 teselas
    int cual = bloque / (CUADRO * CUADRO), dentro = bloque % (CUADRO * CUADRO), cuadros = por_lado / CUADRO;
    return {cual % cuadros * CUADRO + dentro % CUADRO, cual / cuadros * CUADRO + dentro / CUADRO};
}
// endregion

__global__ void por_warps(int n, const float *A, const float *B, float *C, Orden orden) {
    __shared__ float4 a[HONDO][LADO / 4], b[HONDO][LADO / 4];  // a, traspuesta
    int t = threadIdx.x, warp = t / 32, carril = t % 32;
    int fila = (warp / 4 * 8 + carril / 4) * 8;     // cada warp son 8 filas de hilos
    int columna = (warp % 4 * 4 + carril % 4) * 8;  // por 4 columnas
    int2 mia = tesela(orden, blockIdx.x, n / LADO);
    A += size_t(mia.y) * LADO * n;
    B += mia.x * LADO;
    C += size_t(mia.y) * LADO * n + mia.x * LADO;
    float suma[8][8] = {};
    for (int k0 = 0; k0 < n; k0 += HONDO) {
        auto cuatro = [](const float *p) { return *reinterpret_cast<const float4 *>(p); };
        float4 v = cuatro(&A[t / 2 * n + k0 + t % 2 * 4]);
        float *en_a = reinterpret_cast<float *>(a[t % 2 * 4]) + t / 2;
        en_a[0] = v.x, en_a[LADO] = v.y, en_a[2 * LADO] = v.z, en_a[3 * LADO] = v.w;
        b[t / 32][t % 32] = cuatro(&B[size_t(k0 + t / 32) * n + t % 32 * 4]);
        __syncthreads();
        for (int k = 0; k < HONDO; k++) {
            float4 a0 = a[k][fila / 4], a1 = a[k][fila / 4 + 1];
            float4 b0 = b[k][columna / 4], b1 = b[k][columna / 4 + 1];
            float de_a[8] = {a0.x, a0.y, a0.z, a0.w, a1.x, a1.y, a1.z, a1.w};
            float de_b[8] = {b0.x, b0.y, b0.z, b0.w, b1.x, b1.y, b1.z, b1.w};
            for (int i = 0; i < 8; i++)
                for (int j = 0; j < 8; j++) suma[i][j] += de_a[i] * de_b[j];
        }
        __syncthreads();
    }
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j += 4)
            *reinterpret_cast<float4 *>(&C[(fila + i) * n + columna + j]) =
                make_float4(suma[i][j], suma[i][j + 1], suma[i][j + 2], suma[i][j + 3]);
}

int main() {
    const char *nombres[] = {"dispersos", "por filas", "por cuadros"};
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    std::printf("%-12s", "TFLOP/s");
    for (const char *nombre : nombres) std::printf("%14s", nombre);
    std::printf("\n");
    for (int n : {4096, 16384}) {
        const size_t numeros = size_t(n) * n;
        std::vector<float> datos(numeros), salida(numeros), buena(numeros);
        unsigned azar = 1;
        for (float &x : datos) azar = azar * 1664525u + 1013904223u, x = (azar >> 9) / 4194304.0f - 1.0f;
        float *A, *B, *C;
        for (float **p : {&A, &B, &C})
            if (cudaMalloc(p, numeros * sizeof(float)) != cudaSuccess) return std::printf("no cabe\n"), 1;
        cudaMemcpy(A, datos.data(), numeros * sizeof(float), cudaMemcpyHostToDevice);
        std::reverse(datos.begin(), datos.end());
        cudaMemcpy(B, datos.data(), numeros * sizeof(float), cudaMemcpyHostToDevice);
        float menor[3] = {1e9f, 1e9f, 1e9f};
        for (int vez = 0; vez < 7; vez++)
            for (Orden orden : {DISPERSOS, POR_FILAS, POR_CUADROS}) {
                cudaEventRecord(antes);
                por_warps<<<n / LADO * (n / LADO), 256>>>(n, A, B, C, orden);
                cudaEventRecord(despues);
                cudaEventSynchronize(despues);
                float ms;
                cudaEventElapsedTime(&ms, antes, despues);
                menor[orden] = std::min(menor[orden], ms);
                if (vez > 0) continue;
                cudaMemcpy(salida.data(), C, numeros * sizeof(float), cudaMemcpyDeviceToHost);
                if (orden == DISPERSOS) buena = salida;
                if (salida != buena) return std::printf("%s: distinto\n", nombres[orden]), 1;
            }
        std::printf("n = %-8d", n);
        for (float ms : menor) std::printf("%14.2f", 2.0 * n * n * n / ms * 1e-9);
        std::printf("\n");
        for (float *p : {A, B, C}) cudaFree(p);
    }
}
