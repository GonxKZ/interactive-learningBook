#include <cub/cub.cuh>
#include <thrust/execution_policy.h>
#include <thrust/scan.h>
#include <algorithm>
#include <cstdio>
#include <functional>
#include <vector>
#include "hillis.cu"
#include "blelloch.cu"
#include "barajado.cu"
#include "tres-lanzamientos.cu"
#include "un-paso.cu"

constexpr int VECES = 21, CUANTOS = 1 << 26, POCOS = 1 << 21;

struct Version {
    const char *nombre;
    int cada;  // cada cuántos números vuelve a empezar en cero; 0 si es del vector entero
    std::function<void(int)> lanzar;
};

int main() {
    std::vector<int> v(CUANTOS), esperada(CUANTOS), leida(CUANTOS);
    for (int i = 0; i < CUANTOS; i++) v[i] = i * 7 % 10;
    int *datos, *salida, *sumas, *turno;
    Ficha *fichas;
    cudaMalloc(&datos, CUANTOS * sizeof(int));
    cudaMalloc(&salida, CUANTOS * sizeof(int));
    cudaMalloc(&sumas, CUANTOS / TROZO * sizeof(int));
    cudaMalloc(&fichas, CUANTOS / TROZO * sizeof(Ficha));
    cudaMalloc(&turno, sizeof(int));
    cudaMemcpy(datos, v.data(), CUANTOS * sizeof(int), cudaMemcpyHostToDevice);
    size_t bytes;
    void *hueco;
    cub::DeviceScan::ExclusiveSum(nullptr, bytes, datos, salida, CUANTOS);
    cudaMalloc(&hueco, bytes);

    const std::vector<Version> versiones = {
        {"copiar el vector", -1,
         [&](int n) { cudaMemcpyAsync(salida, datos, n * sizeof(int), cudaMemcpyDeviceToDevice); }},
        {"teselas, Hillis y Steele", TESELA,
         [&](int n) { hillis_y_steele<<<n / TESELA, TESELA>>>(datos, salida); }},
        {"teselas, Blelloch", TESELA,
         [&](int n) { blelloch<0><<<n / TESELA, TESELA / 2>>>(datos, salida); }},
        {"  con la cuenta y sin huecos", TESELA,
         [&](int n) { blelloch<TESELA><<<n / TESELA, TESELA / 2>>>(datos, salida); }},
        {"  con huecos", TESELA,
         [&](int n) { blelloch<32><<<n / TESELA, TESELA / 2>>>(datos, salida); }},
        {"teselas, con barajados", TESELA,
         [&](int n) { barajado<<<n / TESELA, TESELA>>>(datos, salida); }},
        {"entero, en tres lanzamientos", 0,
         [&](int n) {
             sumar_trozos<<<n / TROZO, HILOS>>>(datos, sumas);
             prefijos_de_las_sumas<<<1, 1024>>>(sumas, n / TROZO);
             recorrer_trozos<<<n / TROZO, HILOS>>>(datos, sumas, salida);
         }},
        {"entero, en un paso", 0,
         [&](int n) {
             cudaMemsetAsync(fichas, 0, n / TROZO * sizeof(Ficha));
             cudaMemsetAsync(turno, 0, sizeof(int));
             un_paso<<<n / TROZO, HILOS>>>(datos, salida, fichas, turno);
         }},
        {"entero, CUB", 0, [&](int n) { cub::DeviceScan::ExclusiveSum(hueco, bytes, datos, salida, n); }},
        {"entero, Thrust", 0,
         [&](int n) { thrust::exclusive_scan(thrust::device, datos, datos + n, salida); }},
    };

    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    std::vector<std::vector<float>> menores(2, std::vector<float>(versiones.size(), 1e9f));
    for (int caso = 0; caso < 2; caso++)
        for (int vez = 0; vez <= VECES; vez++)
            for (size_t n = 0; n < versiones.size(); n++) {
                const int cuantos = caso == 0 ? POCOS : CUANTOS;
                versiones[n].lanzar(cuantos);  // sin medir, para que cada una se encuentre lo suyo en la L2
                cudaEventRecord(antes);
                versiones[n].lanzar(cuantos);
                cudaEventRecord(despues);
                cudaEventSynchronize(despues);
                float ms;
                cudaEventElapsedTime(&ms, antes, despues);
                if (vez > 0) menores[caso][n] = std::min(menores[caso][n], ms);
                if (vez > 0 || versiones[n].cada < 0) continue;
                for (int i = 0, corre = 0; i < cuantos; corre += v[i++]) {
                    if (versiones[n].cada > 0 && i % versiones[n].cada == 0) corre = 0;
                    esperada[i] = corre;
                }
                cudaMemcpy(leida.data(), salida, cuantos * sizeof(int), cudaMemcpyDeviceToHost);
                if (!std::equal(leida.begin(), leida.begin() + cuantos, esperada.begin())) {
                    std::printf("%s: esta mal\n", versiones[n].nombre);
                    return 1;
                }
            }
    std::printf("%-30s %18s %12s\n", "milisegundos", "8 MiB, en la L2", "256 MiB");
    for (size_t n = 0; n < versiones.size(); n++)
        std::printf("%-30s %18.3f %12.2f\n", versiones[n].nombre, menores[0][n], menores[1][n]);
}
