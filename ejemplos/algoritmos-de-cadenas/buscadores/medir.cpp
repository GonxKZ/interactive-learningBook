#include <cstdio>
#include <cstdlib>
#include <functional>
#include <span>

#include "buscar.hpp"
#include "reloj.hpp"
#include "textos.hpp"

int main(int argc, char**) {
    using Buscar = std::function<std::size_t(std::string_view, std::string_view)>;
    const std::vector<std::pair<const char*, Buscar>> maneras = {
        {"ingenua", [](auto t, auto p) { return ingenua(t, p); }},
        {"KMP", [](auto t, auto p) { return kmp(t, p); }},
        {"KMP con bucle", [](auto t, auto p) { return kmp_con_bucle(t, p); }},
        {"Rabin-Karp", [](auto t, auto p) { return rabin_karp(t, p, 1'000'003); }},
        {"Horspool", [](auto t, auto p) { return horspool(t, p); }},
        {"find", [](auto t, auto p) { return t.find(p); }},
        {"memmem",
         [](auto t, auto p) {
             const void* donde = memmem(t.data(), t.size(), p.data(), p.size());
             return donde ? static_cast<std::size_t>(static_cast<const char*>(donde) - t.data()) : nada;
         }},
        {"filtro", filtro},
        {"filtro y KMP", mixta},
    };
    auto textos = casos();
    std::vector<const char*> columnas = {"26 letras", "el libro", "4 letras", "a...ab", "ba...a", "a..b..a"};
    std::size_t filas = maneras.size();
    if (argc > 1) textos = {textos[1]}, columnas = {columnas[1]}, filas = 2;    // solo el principio
    std::printf("ciclos por letra");
    for (const char* columna : columnas) std::printf("%10s", columna);
    std::puts("");
    for (const auto& [nombre, buscar] : std::span(maneras).first(filas)) {
        std::printf("%-16s", nombre);
        for (const auto& [cual, texto, patron] : textos) {
            volatile std::size_t donde = 0;
            const double ns = la_mejor(150, [&] { donde = buscar(texto, patron); });
            if (donde != nada) return EXIT_FAILURE;
            std::printf("%10.2f", ns / un_ciclo() / static_cast<double>(texto.size()));
        }
        std::puts("");
    }
}
