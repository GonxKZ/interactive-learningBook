#pragma once
#include <algorithm>

/** Lo que tarda un lanzamiento, en milisegundos, medido en la propia GPU. */
template <class Lanzar>
float una_vez(Lanzar lanzar) {
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    float ms;
    cudaEventRecord(antes);
    lanzar();
    cudaEventRecord(despues);
    cudaEventSynchronize(despues);
    cudaEventElapsedTime(&ms, antes, despues);
    cudaEventDestroy(antes);
    cudaEventDestroy(despues);
    return ms;
}

/** El menor de veinte. Antes repite un rato, para que la GPU suba de reloj. */
template <class Lanzar>
float medir(Lanzar lanzar) {
    for (float gastado = 0; gastado < 100;) gastado += una_vez(lanzar);
    float menor = una_vez(lanzar);
    for (int vez = 1; vez < 20; ++vez) menor = std::min(menor, una_vez(lanzar));
    return menor;
}
