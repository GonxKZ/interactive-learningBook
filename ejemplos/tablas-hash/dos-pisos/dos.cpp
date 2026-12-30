#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>

using Clave = std::uint64_t;
constexpr Clave primo = (Clave{1} << 61) - 1;
std::mt19937_64 azar(2026);

// region: funcion
// Una función de la familia ((a·k + b) mod p) mod m, sacada al azar.
struct Funcion {
    Clave a = 1 + azar() % (primo - 1);
    Clave b = azar() % primo;
    std::size_t m;

    explicit Funcion(std::size_t casillas) : m(casillas) {}
    std::size_t operator()(Clave k) const {
        return static_cast<Clave>((static_cast<unsigned __int128>(a) * k + b) % primo) % m;
    }
};
// endregion

// region: piso-de-abajo
struct Tabla {
    Funcion h{1};
    std::vector<Clave> casilla;  // el 0 es «vacía»
    int intentos = 0;
};

bool caben(const Funcion& h, const std::vector<Clave>& claves, std::vector<Clave>& casilla) {
    std::ranges::fill(casilla, 0);
    for (Clave k : claves) {
        if (casilla[h(k)] != 0) return false;
        casilla[h(k)] = k;
    }
    return true;
}

// Con l claves, l² casillas. Se sacan funciones hasta que no choque ninguna pareja.
Tabla construir(const std::vector<Clave>& claves) {
    Tabla c;
    c.casilla.resize(claves.size() * claves.size());
    do {
        c.h = Funcion(c.casilla.size());
        ++c.intentos;
    } while (!caben(c.h, claves, c.casilla));
    return c;
}
// endregion

int main() {
    const std::size_t n = 100'000;
    std::vector<Clave> claves(n);
    for (Clave& k : claves) k = 1 + azar() % (primo - 1);

    // region: piso-de-arriba
    int intentos = 0;
    std::size_t abajo = 0;
    Funcion arriba(n);
    std::vector<std::vector<Clave>> grupos;
    do {
        arriba = Funcion(n);
        ++intentos;
        grupos.assign(n, {});
        for (Clave k : claves) grupos[arriba(k)].push_back(k);
        abajo = 0;
        for (const auto& g : grupos) abajo += g.size() * g.size();
    } while (abajo > 4 * n);
    // endregion

    std::vector<Tabla> tablas;
    int peor = 0;
    std::size_t a_la_primera = 0, con_claves = 0;
    for (const auto& g : grupos) {
        tablas.push_back(construir(g));
        if (g.empty()) continue;
        ++con_claves;
        a_la_primera += tablas.back().intentos == 1;
        peor = std::max(peor, tablas.back().intentos);
    }

    // region: buscar
    auto esta = [&](Clave k) {
        const Tabla& c = tablas[arriba(k)];
        return !c.casilla.empty() && c.casilla[c.h(k)] == k;
    };
    // endregion

    std::printf("%zu claves\n", n);
    std::printf("funciones probadas arriba   %8d\n", intentos);
    std::printf("casillas abajo              %8zu  (%.2f por clave)\n", abajo, double(abajo) / double(n));
    std::printf("tablas con alguna clave     %8zu\n", con_claves);
    std::printf("  resueltas a la primera    %8zu\n", a_la_primera);
    std::printf("  la que más ha necesitado  %8d\n", peor);
    std::printf("claves encontradas          %8ld\n", std::ranges::count_if(claves, esta));
}
