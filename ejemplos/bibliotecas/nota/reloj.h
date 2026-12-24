// Milisegundos hasta que la GPU acaba lo que se le ha pedido.
#pragma once
#include <algorithm>
#include <chrono>
#include <cuda_runtime.h>

template <class Trabajo> double tarda(Trabajo trabajo) {
    cudaDeviceSynchronize();
    const auto antes = std::chrono::steady_clock::now();
    trabajo();
    cudaDeviceSynchronize();
    const auto despues = std::chrono::steady_clock::now();
    return std::chrono::duration<double, std::milli>(despues - antes).count();
}

// La mejor de varias, después de una que no cuenta.
template <class Trabajo> double la_mejor(Trabajo trabajo, int veces = 15) {
    trabajo();
    double mejor = 1e30;
    for (int v = 0; v < veces; v++) mejor = std::min(mejor, tarda(trabajo));
    return mejor;
}
