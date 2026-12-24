#include <cstdio>
#include <cstring>
#include <random>
#include <string>

#include "fm.hpp"
#include "reloj.hpp"

int main() {
    std::mt19937 azar(11);
    std::string texto(std::size_t{1} << 24, ' ');
    for (char& c : texto) c = LETRAS[azar() % 4];
    std::vector<std::string> patrones(1'000);
    for (auto& p : patrones) p = texto.substr(azar() % (texto.size() - 20), 20);

    Puestos sa;
    const double preparar = la_mejor(2, [&] { sa = doblando(texto); });
    std::size_t hay = 0, van = 0;
    const double leerlo = la_mejor(20, [&] {
        hay = 0;
        const char *aqui = texto.data(), *fin = aqui + texto.size();
        while (const void* donde = memmem(aqui, static_cast<std::size_t>(fin - aqui), patrones[0].data(), 20)) {
            ++hay;
            aqui = static_cast<const char*>(donde) + 1;
        }
        usa(hay);
    });
    const double preguntar = la_mejor(5, [&] {
        van = 0;
        for (const auto& p : patrones) van += busca(texto, sa, p).size();
        usa(van);
    }) / static_cast<double>(patrones.size());
    if (busca(texto, sa, patrones[0]).size() != hay || van < patrones.size()) return 1;
    std::printf("16 777 216 letras\n");
    std::printf("leerlo todo con memmem   %8.1f ms\n", leerlo / 1e6);
    std::printf("ordenar los finales      %8.1f ms\n", preparar / 1e6);
    std::printf("preguntar al array       %8.4f ms\n", preguntar / 1e6);
    std::printf("sale a cuenta a partir de %.0f preguntas\n", preparar / (leerlo - preguntar));
}
