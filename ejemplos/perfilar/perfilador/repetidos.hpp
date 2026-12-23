#pragma once
#include <array>
#include <charconv>
#include <random>
#include <string>
#include <vector>

std::string texto;  // veinte mil números menores que mil

extern "C" {
[[gnu::noipa]] const char* leer(const char* desde, int& numero) {
    auto fin = texto.data() + texto.size();
    return std::from_chars(desde, fin, numero).ptr + 1;
}

// region: lista
using Lista = std::vector<int>;

[[gnu::noipa]] bool es_nuevo_en_lista(Lista& vistos, int numero) {
    for (int visto : vistos)
        if (visto == numero) return false;
    vistos.push_back(numero);
    return true;
}
// endregion

// region: tabla
using Tabla = std::array<bool, 1000>;

[[gnu::noipa]] bool es_nuevo_en_tabla(Tabla& vistos, int numero) {
    bool nuevo = !vistos[numero];
    vistos[numero] = true;
    return nuevo;
}
// endregion
}

// region: sumar
template <class Vistos, auto es_nuevo>
[[gnu::always_inline]] inline long sumar_sin_repetir() {
    Vistos vistos = {};
    long suma = 0;
    auto fin = texto.data() + texto.size();
    for (const char* aqui = texto.data(); aqui < fin;) {
        int numero = 0;
        aqui = leer(aqui, numero);
        if (es_nuevo(vistos, numero)) suma += numero;
    }
    return suma;
}
// endregion

extern "C" {
[[gnu::noipa]] long con_lista() {
    return sumar_sin_repetir<Lista, es_nuevo_en_lista>();
}
[[gnu::noipa]] long con_tabla() {
    return sumar_sin_repetir<Tabla, es_nuevo_en_tabla>();
}
}

inline void preparar() {
    std::mt19937 azar(1);
    for (int i = 0; i < 20'000; i++)
        texto += std::to_string(azar() % 1000) + " ";
}
