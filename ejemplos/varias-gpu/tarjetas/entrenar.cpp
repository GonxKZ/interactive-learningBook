// Una red muy pequeña aprende a dibujar una onda, en una tarjeta y en cuatro.
#include <array>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <random>

#include "colectivas.h"

constexpr int OCULTAS = 32, PARAMETROS = 3 * OCULTAS + 4, LOTE = 64, PASOS = 3000;
using Pesos = std::vector<float>;

struct Muestra {
    float x, y;
};
Muestra muestra(int paso, int cual) {
    std::minstd_rand azar(paso * LOTE + cual + 1);
    azar.discard(3);
    const float x = std::uniform_real_distribution<float>(-1, 1)(azar);
    return {x, std::sin(5 * x)};
}

/** Suma a «g» lo que pide cambiar una muestra, y devuelve el error que ha cometido. */
float una_muestra(const Pesos &w, Muestra m, Pesos &g) {
    std::array<float, OCULTAS> h;
    float salida = w[3 * OCULTAS];
    for (int i = 0; i < OCULTAS; i++) {
        h[i] = std::tanh(w[3 * i] * m.x + w[3 * i + 1]);
        salida += w[3 * i + 2] * h[i];
    }
    const float error = salida - m.y, d = 2 * error / LOTE;
    g[3 * OCULTAS] += d;
    for (int i = 0; i < OCULTAS; i++) {
        const float dentro = d * w[3 * i + 2] * (1 - h[i] * h[i]);
        g[3 * i] += dentro * m.x;
        g[3 * i + 1] += dentro;
        g[3 * i + 2] += d * h[i];
    }
    return error * error;
}

/** Adam sobre los parámetros que le toquen. Guarda dos números por cada uno. */
struct Adam {
    std::vector<float> m, v;
    explicit Adam(size_t n) : m(n), v(n) {}
    void mover(std::span<float> w, std::span<const float> g, int paso) {
        const float a = 1 - std::pow(0.9f, paso), b = 1 - std::pow(0.999f, paso);
        for (size_t i = 0; i < w.size(); i++) {
            m[i] = 0.9f * m[i] + 0.1f * g[i];
            v[i] = 0.999f * v[i] + 0.001f * g[i] * g[i];
            w[i] -= 0.003f * (m[i] / a) / (std::sqrt(v[i] / b) + 1e-8f);
        }
    }
};

Pesos al_empezar() {
    std::minstd_rand azar(7);
    std::normal_distribution<float> campana(0, 1);
    Pesos w(PARAMETROS);
    for (int i = 0; i < 3 * OCULTAS; i++) w[i] = campana(azar) * (i % 3 == 2 ? 0.2f : 2.0f);
    return w;
}

float error_final(const Pesos &w) {
    Pesos nadie(PARAMETROS);
    float suma = 0;
    for (int i = 0; i < 1000; i++) {
        const float x = -1 + i * 0.002f;
        suma += una_muestra(w, {x, std::sin(5 * x)}, nadie);
    }
    return suma / 1000;
}

enum class Reparto { SIN_HABLAR, DATOS, ZERO };

struct Final {
    std::vector<Pesos> pesos;
    size_t de_adam, bytes;
};

Final entrenar(int cuantas, Reparto reparto) {
    Final f{std::vector<Pesos>(cuantas, al_empezar()), 0, 0};
    const auto tarjetas = en_todas<float>(cuantas, {10, 13.4}, [&](Tarjeta<float> &t) {
        Pesos &w = f.pesos[t.yo];
        const size_t trozo = PARAMETROS / t.cuantas, mio = t.yo * trozo;
        Adam adam(reparto == Reparto::ZERO ? trozo : PARAMETROS);
        const int mias = LOTE / t.cuantas;
        for (int paso = 0; paso < PASOS; paso++) {
            // region: paso
            Pesos g(PARAMETROS);
            for (int i = t.yo * mias; i < (t.yo + 1) * mias; i++)
                una_muestra(w, muestra(paso, i), g);
            if (reparto == Reparto::DATOS) {
                allreduce_en_anillo<float>(t, g);
                adam.mover(w, g, paso + 1);
            } else if (reparto == Reparto::ZERO) {
                reduce_scatter<float>(t, g);
                const std::span todos(w), pide(g);
                adam.mover(todos.subspan(mio, trozo),
                           pide.subspan(mio, trozo), paso + 1);
                all_gather<float>(t, w);
            }
            // endregion
            else {
                for (float &x : g) x *= t.cuantas;  // la media es solo la de sus muestras
                adam.mover(w, g, paso + 1);
            }
        }
        if (t.yo == 0) f.de_adam = 2 * adam.m.size();
    });
    f.bytes = tarjetas[0].bytes / PASOS;
    return f;
}

int main() {
    const Final una = entrenar(1, Reparto::DATOS), datos = entrenar(4, Reparto::DATOS),
                zero = entrenar(4, Reparto::ZERO), solas = entrenar(4, Reparto::SIN_HABLAR);
    auto iguales = [](const Pesos &a, const Pesos &b) { return std::memcmp(a.data(), b.data(), 4 * a.size()) == 0; };
    auto lejos = [](const Pesos &a, const Pesos &b) {
        float peor = 0;
        for (size_t i = 0; i < a.size(); i++) peor = std::max(peor, std::abs(a[i] - b[i]));
        return peor;
    };
    std::printf("%-28s %10s %14s %16s %16s\n", "", "error", "las 4 iguales", "numeros de Adam", "bytes por paso");
    auto fila = [&](const char *nombre, const Final &f) {
        bool todas = true;
        for (const Pesos &w : f.pesos) todas &= iguales(w, f.pesos[0]);
        std::printf("%-28s %10.1e %14s %16zu %16zu\n", nombre, error_final(f.pesos[0]),
                    f.pesos.size() == 1 ? "" : todas ? "si" : "no", f.de_adam, f.bytes);
    };
    fila("una tarjeta, 64 muestras", una);
    fila("cuatro, sin hablar", solas);
    fila("cuatro, con AllReduce", datos);
    fila("cuatro, con ZeRO", zero);
    std::printf("\nZeRO y AllReduce acaban con los mismos bits: %s\n", iguales(datos.pesos[0], zero.pesos[0]) ? "si" : "no");
    std::printf("el peso que mas se aparta del de una sola tarjeta: %.1e\n", lejos(una.pesos[0], datos.pesos[0]));
}
