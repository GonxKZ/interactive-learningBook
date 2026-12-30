#include <algorithm>
#include <chrono>
#include <cstdio>

const int HILOS = 256, POR_BLOQUE = 16 << 10;

__global__ void leer(const float4 *__restrict__ x, float *y) {
    constexpr int CUANTOS = POR_BLOQUE / sizeof(float4);
    float suma = 0;
    for (int i = threadIdx.x; i < CUANTOS; i += HILOS) {
        const float4 q = x[blockIdx.x * CUANTOS + i];
        suma += q.x + q.y + q.z + q.w;
    }
    if (suma == 1.5f) y[0] = suma;
}

int main() {
    cudaDeviceProp ficha;
    cudaGetDeviceProperties(&ficha, 0);
    std::printf("L2 %d KiB, se pueden apartar %d KiB, ventana de hasta %d KiB\n\n", ficha.l2CacheSize >> 10,
                ficha.persistingL2CacheMaxSize >> 10, ficha.accessPolicyMaxWindowSize >> 10);
    float4 *tabla, *datos;
    float *y;
    cudaMalloc(&tabla, 32 << 20);
    cudaMalloc(&datos, 1 << 30);
    cudaMalloc(&y, sizeof(float));
    cudaMemset(tabla, 0, 32 << 20);
    cudaMemset(datos, 0, 1 << 30);
    double otros[2] = {1e9, 1e9};
    const int DE_PASO = 64;  // MiB que se leen entre una vuelta a la tabla y la siguiente

    auto medir = [&](int mib, bool apartar) {
        cudaStream_t cola;
        cudaStreamCreate(&cola);
        cudaDeviceSetLimit(cudaLimitPersistingL2CacheSize, apartar ? ficha.persistingL2CacheMaxSize : 0);
        if (apartar) {
            // region: ventana
            cudaStreamAttrValue atributo{};
            atributo.accessPolicyWindow.base_ptr = tabla;
            atributo.accessPolicyWindow.num_bytes = std::size_t(mib) << 20;
            atributo.accessPolicyWindow.hitRatio = 1;
            atributo.accessPolicyWindow.hitProp = cudaAccessPropertyPersisting;
            atributo.accessPolicyWindow.missProp = cudaAccessPropertyStreaming;
            cudaStreamSetAttribute(cola, cudaStreamAttributeAccessPolicyWindow, &atributo);
            // endregion
        }
        double menor = 1e9;
        for (int vuelta = 0; vuelta < 60; ++vuelta) {
            leer<<<(DE_PASO << 20) / POR_BLOQUE, HILOS, 0, cola>>>(datos + (vuelta % 16) * (DE_PASO << 16), y);
            cudaStreamSynchronize(cola);
            auto antes = std::chrono::steady_clock::now();
            leer<<<(mib << 20) / POR_BLOQUE, HILOS, 0, cola>>>(tabla, y);
            cudaStreamSynchronize(cola);
            std::chrono::duration<double, std::micro> us = std::chrono::steady_clock::now() - antes;
            if (vuelta > 4) menor = std::min(menor, us.count());
        }
        if (mib == 20)  // con la tabla de 20 MiB dentro, ¿cuánto se tarda en releer otros 16?
            for (int vuelta = 0; vuelta < 40; ++vuelta) {
                cudaStreamSynchronize(cola);
                auto antes = std::chrono::steady_clock::now();
                leer<<<(16 << 20) / POR_BLOQUE, HILOS, 0, cola>>>(datos, y);
                cudaStreamSynchronize(cola);
                std::chrono::duration<double, std::micro> us = std::chrono::steady_clock::now() - antes;
                if (vuelta > 4) otros[apartar] = std::min(otros[apartar], us.count());
            }
        // region: soltar
        cudaCtxResetPersistingL2Cache();
        // endregion
        cudaStreamDestroy(cola);
        return menor;
    };
    std::printf("tabla     us, tal cual   us, apartada\n");
    for (int mib : {4, 8, 16, 20, 22, 24, 32}) {
        double tal_cual = 1e9, apartada = 1e9;
        for (int vez = 0; vez < 3; ++vez) {
            tal_cual = std::min(tal_cual, medir(mib, false));
            apartada = std::min(apartada, medir(mib, true));
        }
        std::printf("%2d MiB %13.0f %14.0f\n", mib, tal_cual, apartada);
    }
    std::printf("\nreleer otros 16 MiB, con la de 20 sin apartar: %.0f us\n", otros[0]);
    std::printf("releer otros 16 MiB, con la de 20 apartada:    %.0f us\n", otros[1]);
}
