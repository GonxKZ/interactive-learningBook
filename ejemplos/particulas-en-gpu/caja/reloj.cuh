// Marcas de tiempo que pone la propia GPU.
#pragma once
#include <algorithm>
#include <chrono>

#include "caja.cuh"

struct Marca {
    cudaEvent_t evento;
    Marca() { bien(cudaEventCreate(&evento)); }
    void poner(cudaStream_t cola = nullptr) { bien(cudaEventRecord(evento, cola)); }
};

/** Milisegundos entre dos marcas. */
inline float entre(const Marca &una, const Marca &otra) {
    float ms;
    bien(cudaEventSynchronize(otra.evento));
    bien(cudaEventElapsedTime(&ms, una.evento, otra.evento));
    return ms;
}

/** Una décima de segundo de pasos, para que la tarjeta suba de reloj. */
inline void calentar(Caja &caja) {
    auto fin = std::chrono::steady_clock::now() + std::chrono::milliseconds(100);
    while (std::chrono::steady_clock::now() < fin) {
        caja.un_paso();
        bien(cudaDeviceSynchronize());
    }
}
