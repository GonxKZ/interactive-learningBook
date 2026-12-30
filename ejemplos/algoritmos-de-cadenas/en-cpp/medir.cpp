#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <functional>
#include <iterator>
#include <string>

#include "reloj.hpp"

int main() {
    std::ifstream archivo("libro.txt");
    const std::string libro{std::istreambuf_iterator<char>(archivo), {}};
    // Ninguna de las tres medidas de esta frase está en el libro.
    const std::string frase = "barcos de vela que cruzaban el puerto de noche y sin una sola lu";
    std::puts("ciclos por cada letra del libro");
    std::printf("%-26s%8s%8s%8s%13s\n", "letras del patrón", "4", "16", "64", "preparar 16");
    const auto mide = [&](const char* nombre, auto prepara, auto busca) {
        std::printf("%-26s", nombre);
        for (const std::size_t m : {4, 16, 64}) {
            const std::string patron = frase.substr(0, m);
            const auto listo = prepara(patron);
            volatile std::size_t donde = 0;
            const double ns = la_mejor(100, [&] { donde = busca(listo); });
            if (donde < libro.size()) std::exit(EXIT_FAILURE);
            std::printf("%8.2f", ns / un_ciclo() / static_cast<double>(libro.size()));
        }
        const std::string patron = frase.substr(0, 16);
        const double ns = la_mejor(1000, [&] {
            for (int i = 0; i < 100; ++i) {
                auto listo = prepara(patron);
                asm volatile("" : : "r"(&listo) : "memory");
            }
        });
        std::printf("%13.0f\n", ns / un_ciclo() / 100);
    };
    const auto nada = [](const std::string& patron) { return std::string_view(patron); };
    const auto con = [&](const auto& buscador) {
        return static_cast<std::size_t>(std::search(libro.begin(), libro.end(), buscador) - libro.begin());
    };
    mide("find", nada, [&](std::string_view patron) { return libro.find(patron); });
    mide("search", nada, [&](std::string_view patron) {
        return static_cast<std::size_t>(std::search(libro.begin(), libro.end(), patron.begin(), patron.end()) -
                                        libro.begin());
    });
    mide("boyer_moore", [](const std::string& p) { return std::boyer_moore_searcher(p.begin(), p.end()); }, con);
    mide("boyer_moore_horspool",
         [](const std::string& p) { return std::boyer_moore_horspool_searcher(p.begin(), p.end()); }, con);
    mide("memmem", nada, [&](std::string_view patron) {
        const void* donde = memmem(libro.data(), libro.size(), patron.data(), patron.size());
        return donde ? static_cast<std::size_t>(static_cast<const char*>(donde) - libro.data()) : libro.npos;
    });
}
