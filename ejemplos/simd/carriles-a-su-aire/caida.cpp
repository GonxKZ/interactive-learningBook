#include "medir.hpp"
#include <algorithm>
#include <array>
#include <bit>
#include <cstdio>
#include <cstring>
#include <random>

// region: una
// En cuántos pasos llega al suelo una partícula que se suelta desde esa altura.
int pasos_hasta_el_suelo(float altura) {
    float velocidad = 0;
    int pasos = 0;
    while (altura > 0) {
        velocidad += 0.01f;
        altura -= velocidad;
        ++pasos;
    }
    return pasos;
}
// endregion

// region: dieciseis
using Reales [[gnu::vector_size(64)]] = float;
using Enteros [[gnu::vector_size(64)]] = int;

bool alguna(Enteros mascara) {
    int todas = 0;
    for (int c = 0; c < 16; ++c) todas |= mascara[c];
    return todas != 0;
}

Enteros pasos_hasta_el_suelo(Reales altura) {
    Reales velocidad{};
    Enteros pasos{};
    Enteros en_el_aire = altura > 0;
    while (alguna(en_el_aire)) {
        velocidad += 0.01f;
        altura = en_el_aire ? altura - velocidad : altura;
        pasos = en_el_aire ? pasos + 1 : pasos;
        en_el_aire = altura > 0;
    }
    return pasos;
}
// endregion

constexpr int n = 4096;
alignas(64) static float alturas[n];
alignas(64) static int una[n], dieciseis[n];

int de_una_en_una() {
    for (int i = 0; i < n; ++i) una[i] = pasos_hasta_el_suelo(alturas[i]);
    return una[0];
}

int de_dieciseis_en_dieciseis() {
    for (int i = 0; i < n; i += 16) {
        Reales suyas;
        std::memcpy(&suyas, alturas + i, sizeof suyas);
        const Enteros pasos = pasos_hasta_el_suelo(suyas);
        std::memcpy(dieciseis + i, &pasos, sizeof pasos);
    }
    return dieciseis[0];
}

void mide(const char* titulo) {
    const double sola = por_vuelta(n, de_una_en_una);
    const double junta = por_vuelta(n, de_dieciseis_en_dieciseis);
    long utiles = 0, gastados = 0;
    for (int i = 0; i < n; i += 16) {
        const auto [menos, mas] = std::minmax_element(dieciseis + i, dieciseis + i + 16);
        gastados += 16 * *mas;
        for (int c = 0; c < 16; ++c) utiles += dieciseis[i + c];
    }
    std::printf("%s %7.0f %12.0f %17.0f %%%s\n", titulo, sola, junta, 100.0 * utiles / gastados,
                std::equal(una, una + n, dieciseis) ? "" : "   MAL");
}

int main() {
    fijar();
    std::mt19937 azar(1);
    std::exponential_distribution<float> altura(0.2f);
    for (float& h : alturas) h = altura(azar);
    std::puts("                        de una  de dieciséis  carriles ocupados");
    mide("según vienen          ");
    std::sort(alturas, alturas + n);
    mide("ordenadas por altura  ");
}
