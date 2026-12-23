#include <algorithm>
#include <chrono>
#include <cstdio>
#include <functional>
#include <vector>
#include "kernels.cu"

int main() {
    std::printf("              ms    teselas,  teselas,  teselas,\n");
    std::printf("   n     directa   sin mas   relleno   XOR\n");
    for (int n : {1024, 1536, 4096}) {
        const std::size_t numeros = std::size_t(n) * n;
        std::vector<float> datos(numeros), salida(numeros);
        for (std::size_t i = 0; i < numeros; ++i) datos[i] = i % 100003;
        float *a, *b;
        cudaMalloc(&a, numeros * sizeof(float));
        cudaMalloc(&b, numeros * sizeof(float));
        cudaMemcpy(a, datos.data(), numeros * sizeof(float), cudaMemcpyHostToDevice);
        const dim3 bloque(LADO, 8), teselas(n / LADO, n / LADO);
        const std::function<void()> lanzar[] = {
            [&] { directa<<<dim3(n / LADO, n / 8), bloque>>>(a, b, n); },
            [&] { por_teselas<SEGUIDO><<<teselas, bloque>>>(a, b, n); },
            [&] { por_teselas<CON_RELLENO><<<teselas, bloque>>>(a, b, n); },
            [&] { por_teselas<CON_XOR><<<teselas, bloque>>>(a, b, n); }};
        double menor[4] = {1e9, 1e9, 1e9, 1e9};
        for (int vez = 0; vez < 200; ++vez)
            for (int c = 0; c < 4; ++c) {
                if (vez == 0) cudaMemset(b, 0xff, numeros * sizeof(float));
                cudaDeviceSynchronize();
                auto antes = std::chrono::steady_clock::now();
                lanzar[c]();
                cudaDeviceSynchronize();
                std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
                if (vez > 0) menor[c] = std::min(menor[c], ms.count());
                if (vez > 0) continue;
                cudaMemcpy(salida.data(), b, numeros * sizeof(float), cudaMemcpyDeviceToHost);
                for (int f = 0; f < n; ++f)
                    for (int k = 0; k < n; ++k)
                        if (salida[std::size_t(k) * n + f] != datos[std::size_t(f) * n + k]) return std::puts("esta mal"), 1;
            }
        std::printf("%5d %10.3f %9.3f %9.3f %9.3f\n", n, menor[0], menor[1], menor[2], menor[3]);
        cudaFree(a);
        cudaFree(b);
    }
}
