// Dos multiplicaciones con una función en medio, Z = max(X A, 0) B, repartidas entre cuatro tarjetas.
#include <cstdio>
#include <random>

#include "colectivas.h"

struct Matriz {
    int filas, columnas;
    std::vector<float> x;
    Matriz(int f, int c) : filas(f), columnas(c), x(size_t(f) * c) {}
    float &operator()(int f, int c) { return x[size_t(f) * columnas + c]; }
    float operator()(int f, int c) const { return x[size_t(f) * columnas + c]; }

    Matriz trozo(int f0, int f1, int c0, int c1) const {
        Matriz t(f1 - f0, c1 - c0);
        for (int f = f0; f < f1; f++)
            for (int c = c0; c < c1; c++) t(f - f0, c - c0) = (*this)(f, c);
        return t;
    }
};

Matriz operator*(const Matriz &a, const Matriz &b) {
    Matriz c(a.filas, b.columnas);
    for (int f = 0; f < a.filas; f++)
        for (int k = 0; k < a.columnas; k++)
            for (int j = 0; j < b.columnas; j++) c(f, j) += a(f, k) * b(k, j);
    return c;
}

Matriz sin_negativos(Matriz m) {
    for (float &x : m.x) x = std::max(x, 0.0f);
    return m;
}

// Enteros pequeños, para que las sumas salgan exactas en cualquier orden.
Matriz al_azar(int filas, int columnas, unsigned semilla) {
    std::minstd_rand azar(semilla);
    std::uniform_int_distribution entre(-3, 3);
    Matriz m(filas, columnas);
    for (float &x : m.x) x = entre(azar);
    return m;
}

int main() {
    constexpr int P = 4, LOTE = 32, ANCHO = 128, HONDO = 512;
    constexpr int DE_HONDO = HONDO / P, DE_ANCHO = ANCHO / P;
    const Matriz X = al_azar(LOTE, ANCHO, 1), A = al_azar(ANCHO, HONDO, 2), B = al_azar(HONDO, ANCHO, 3);
    const Matriz entera = sin_negativos(X * A) * B;

    auto probar = [&](const char *nombre, auto programa) {
        std::vector<Matriz> salida(P, Matriz(LOTE, ANCHO));
        const auto tarjetas = en_todas<float>(P, {10, 13.4}, [&](Tarjeta<float> &t) { salida[t.yo] = programa(t); });
        int bien = 0;
        for (size_t i = 0; i < entera.x.size(); i++) bien += salida[P - 1].x[i] == entera.x[i];
        std::printf("%-44s %5d de %zu %8.1f KB\n", nombre, bien, entera.x.size(), tarjetas[0].bytes / 1e3);
    };
    std::printf("%-44s %13s %11s\n", "", "aciertos", "manda");
    // region: megatron
    probar("A por columnas y B por filas", [&](Tarjeta<float> &t) {
        const int de = t.yo * DE_HONDO, a = de + DE_HONDO;
        const Matriz mi_A = A.trozo(0, ANCHO, de, a);  // columnas enteras
        const Matriz mi_B = B.trozo(de, a, 0, ANCHO);  // filas enteras
        Matriz z = sin_negativos(X * mi_A) * mi_B;
        allreduce_en_anillo<float>(t, z.x);
        return z;
    });
    // endregion
    probar("A por filas, y sumar antes de la funcion", [&](Tarjeta<float> &t) {
        const int de = t.yo * DE_ANCHO, a = de + DE_ANCHO;
        Matriz y = X.trozo(0, LOTE, de, a) * A.trozo(de, a, 0, HONDO);
        allreduce_en_anillo<float>(t, y.x);
        const int suyo = t.yo * DE_HONDO;
        Matriz z = sin_negativos(y).trozo(0, LOTE, suyo, suyo + DE_HONDO) * B.trozo(suyo, suyo + DE_HONDO, 0, ANCHO);
        allreduce_en_anillo<float>(t, z.x);
        return z;
    });
    probar("A por filas, y sumar despues", [&](Tarjeta<float> &t) {
        const int de = t.yo * DE_ANCHO, a = de + DE_ANCHO;
        Matriz z = sin_negativos(X.trozo(0, LOTE, de, a) * A.trozo(de, a, 0, HONDO)) * B;
        allreduce_en_anillo<float>(t, z.x);
        return z;
    });
    std::printf("\nnumeros de A y de B: %d en una sola tarjeta, %d en cada una de cuatro\n", 2 * ANCHO * HONDO,
                2 * ANCHO * HONDO / P);
}
