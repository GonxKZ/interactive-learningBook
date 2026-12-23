#pragma once

constexpr int HILOS = 256, POR_HILO = 16, TROZO = HILOS * POR_HILO;

// Los 16 números seguidos que le tocan a este hilo dentro de un trozo, de cuatro en cuatro.
__device__ void leer(const int *datos, int trozo, int (&x)[POR_HILO]) {
    auto *de_cuatro = reinterpret_cast<const int4 *>(datos + trozo * TROZO) + threadIdx.x * (POR_HILO / 4);
    for (int i = 0; i < POR_HILO; i += 4) {
        int4 c = de_cuatro[i / 4];
        x[i] = c.x, x[i + 1] = c.y, x[i + 2] = c.z, x[i + 3] = c.w;
    }
}

__device__ void escribir(int *salida, int trozo, const int (&x)[POR_HILO]) {
    auto *de_cuatro = reinterpret_cast<int4 *>(salida + trozo * TROZO) + threadIdx.x * (POR_HILO / 4);
    for (int i = 0; i < POR_HILO; i += 4) de_cuatro[i / 4] = make_int4(x[i], x[i + 1], x[i + 2], x[i + 3]);
}

__device__ int sumar(const int (&x)[POR_HILO]) {
    int suma = 0;
    for (int v : x) suma += v;
    return suma;
}

// Cada número se cambia por la suma de los anteriores, empezando en `corre`.
__device__ void recorrer(int (&x)[POR_HILO], int corre) {
    for (int &v : x) {
        int suyo = v;
        v = corre;
        corre += suyo;
    }
}
