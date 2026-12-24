#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <set>
#include <string>
#include <vector>

#include "filtros.hpp"
#include "reloj.hpp"

struct Juego {
    std::vector<u64> dentro, fuera, unas;  // `unas` son de las de dentro
};

// Tantas claves como caben en una tabla cuco al 95 %.
static Juego claves(int doble) {
    const std::size_t n = (std::size_t{4} << doble) * 95 / 100;
    Juego j{std::vector<u64>(n), std::vector<u64>(4'000'000),
            std::vector<u64>(1'000'000)};
    for (std::size_t i = 0; i < n; ++i) j.dentro[i] = mezcla(2 * i + 1);
    for (std::size_t i = 0; i < j.fuera.size(); ++i)
        j.fuera[i] = mezcla(2 * i + 2);
    for (std::size_t i = 0; i < j.unas.size(); ++i)
        j.unas[i] = j.dentro[mezcla(i + 1) % n];
    return j;
}

static std::size_t cuenta(const auto& filtro, Claves claves) {
    std::size_t van = 0;
    for (u64 c : claves) van += filtro.quiza(c, sin_mirar);
    return van;
}

constexpr std::size_t tanda = 10'000;

// Los ciclos por pregunta. Cada tanda es de claves distintas, para que no
// las tenga ya la caché.
static double tiempo(const auto& filtro, Claves claves) {
    volatile std::size_t sale = 0;
    std::size_t vuelta = 0;
    return ciclos(500, [&] {
        const std::size_t desde = vuelta++ % 100 * tanda;
        sale = cuenta(filtro, claves.subspan(desde, tanda));
    }) / tanda;
}

static double lineas(const auto& filtro, Claves claves) {
    std::size_t van = 0;
    for (u64 c : claves) {
        std::set<std::uintptr_t> tocadas;
        filtro.quiza(c, [&](const void* donde) {
            tocadas.insert(reinterpret_cast<std::uintptr_t>(donde) / 64);
        });
        van += tocadas.size();
    }
    return static_cast<double>(van) / static_cast<double>(claves.size());
}

static std::string coma(double x, int cifras) {
    char texto[32];
    std::snprintf(texto, sizeof texto, "%.*f", cifras, x);
    std::ranges::replace(texto, '.', ',');
    return texto;
}

template <class Filtro>
static void fila(const Juego& j) {
    const Filtro filtro(j.dentro);
    // Ninguna de las que están puede faltar.
    if (cuenta(filtro, j.dentro) != j.dentro.size()) std::exit(1);
    const double tasa = static_cast<double>(cuenta(filtro, j.fuera)) /
                        static_cast<double>(j.fuera.size());
    const double bits = static_cast<double>(filtro.bits) /
                        static_cast<double>(j.dentro.size());
    const double cota = -std::log2(tasa);
    const std::string de_mas =
        tasa > 0 ? coma(100 * (bits / cota - 1), 0) + " %" : "";
    const Claves fuera = j.fuera, unas = j.unas;
    std::printf("%-24s%6s%9s%7s%7s%6s%6.0f%6.0f\n", Filtro::nombre,
                coma(bits, 1).c_str(),
                (coma(100 * tasa, 2) + " %").c_str(), de_mas.c_str(),
                coma(lineas(filtro, fuera.first(tanda)), 1).c_str(),
                coma(lineas(filtro, unas.first(tanda)), 1).c_str(),
                tiempo(filtro, fuera), tiempo(filtro, unas));
}

static void tabla(int doble) {
    const Juego j = claves(doble);
    std::printf("%zu claves de 64 bits\n", j.dentro.size());
    std::printf("%24s%6s%9s%7s   líneas        ciclos\n", "", "bits", "",
                "sobre");
    std::printf("%24s%6s%9s%7s%7s%6s%6s%6s\n", "", "/clave", "falla",
                "cota", "no", "sí", "no", "sí");
    fila<Exacta>(j);
    fila<Bloom>(j);
    fila<PorBloques>(j);
    fila<SinSaltos>(j);
    fila<Cuco>(j);
    fila<DeTres<false>>(j);
    fila<DeTres<true>>(j);
}

template <class Filtro>
static void columna(const Juego& j) {
    const Filtro filtro(j.dentro);
    const double megas = static_cast<double>(filtro.bits) / 8e6;
    std::printf("%8s%5.0f%5.0f", coma(megas, 2).c_str(),
                tiempo(filtro, j.fuera), tiempo(filtro, j.unas));
}

static void por_tamanos() {
    std::printf("%9s%18s%18s%18s\n", "", "la tabla  ", "Bloom  ",
                "en una línea");
    std::printf("%9s", "claves");
    for (int i = 0; i < 3; ++i) std::printf("%8s%5s%6s", "MB", "no", "sí");
    std::puts("");
    for (int doble : {12, 14, 16, 18, 20, 22}) {
        const Juego j = claves(doble);
        std::printf("%9zu", j.dentro.size());
        columna<Exacta>(j);
        columna<Bloom>(j);
        columna<PorBloques>(j);
        std::puts("");
    }
}

int main(int cuantos, char** argumentos) {
    cuantos > 1 ? tabla(std::atoi(argumentos[1])) : por_tamanos();
}
