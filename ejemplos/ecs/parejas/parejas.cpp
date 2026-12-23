// Naves con piezas que cuelgan de ellas. Lo que tiene cada entidad es una
// lista de números de 64 bits, y una pareja es uno más.
#include <algorithm>
#include <cstdint>
#include <map>
#include <print>
#include <string>
#include <vector>

// region: pareja
using Id = std::uint64_t;

constexpr Id pareja(Id relacion, Id destino) {
    return relacion << 32 | destino;
}
// endregion

constexpr Id POSICION = 1, CANON = 2, HIJA_DE = 3, PRIMERA = 10;

// region: mundo
struct Tabla {
    std::vector<Id> tiene;  // en orden, para poder compararlas
    std::vector<Id> quien;
};

struct Mundo {
    std::vector<Tabla> tablas;
    std::map<std::vector<Id>, std::size_t> porLoQueTiene;
    std::map<Id, std::vector<std::size_t>> indice;  // en qué tablas está cada

    void crea(Id entidad, std::vector<Id> tiene) {
        std::ranges::sort(tiene);
        const auto [donde, nueva] =
            porLoQueTiene.try_emplace(tiene, tablas.size());
        if (nueva) {
            for (const Id cosa : tiene) indice[cosa].push_back(tablas.size());
            tablas.push_back({tiene, {}});
        }
        tablas[donde->second].quien.push_back(entidad);
    }
    void cada(Id cosa, auto haz) {
        for (const std::size_t cual : indice[cosa])
            for (const Id e : tablas[cual].quien) haz(e);
    }
};
// endregion

std::string nombre(Id cosa) {
    if (cosa == POSICION) return "Posicion";
    if (cosa == CANON) return "Canon";
    return std::string{"(HijaDe, "} + std::to_string(cosa & 0xFFFFFFFF) + ")";
}

int main() {
    {
        Mundo m;
        // region: flota
        const Id nave = 10, otra = 11;
        m.crea(nave, {POSICION});
        m.crea(otra, {POSICION});
        m.crea(12, {POSICION, pareja(HIJA_DE, nave)});
        m.crea(13, {POSICION, CANON, pareja(HIJA_DE, nave)});
        m.crea(14, {POSICION, CANON, pareja(HIJA_DE, nave)});
        m.crea(15, {POSICION, CANON, pareja(HIJA_DE, otra)});
        // endregion
        for (const Tabla& t : m.tablas) {
            std::string todo;
            for (const Id cosa : t.tiene) todo += nombre(cosa) + " ";
            std::print("  {:<32}", todo);
            for (const Id e : t.quien) std::print(" {}", e);
            std::println("");
        }
        std::print("hijas de la 10:");
        // region: hijas
        m.cada(pareja(HIJA_DE, nave), [](Id e) { std::print(" {}", e); });
        // endregion
        std::println("");
    }
    // Mil naves con cuatro cañones cada una.
    std::println("mil naves     tablas  filas para sus hijas  tablas para mover");
    for (const bool conPareja : {true, false}) {
        Mundo m;
        constexpr Id NAVES = 1000;
        std::vector<Id> padre(PRIMERA + NAVES * 5);
        for (Id n = 0; n < NAVES; ++n) m.crea(PRIMERA + n, {POSICION});
        for (Id i = 0; i < NAVES * 4; ++i) {
            const Id e = PRIMERA + NAVES + i, nave = PRIMERA + i % NAVES;
            padre[e] = nave;
            std::vector<Id> tiene{POSICION, CANON};
            tiene.push_back(conPareja ? pareja(HIJA_DE, nave) : HIJA_DE);
            m.crea(e, tiene);
        }
        // Las hijas de una nave, y cuántas filas se han mirado para dar con ellas.
        int miradas = 0, hijas = 0;
        const Id busca = conPareja ? pareja(HIJA_DE, PRIMERA + 7) : HIJA_DE;
        m.cada(busca, [&](Id e) {
            ++miradas;
            hijas += padre[e] == PRIMERA + 7;
        });
        if (hijas != 4) return 1;
        std::println("{:<12}{:>8}{:>22}{:>19}",
                     conPareja ? "con pareja" : "con un campo", m.tablas.size(),
                     miradas, m.indice[POSICION].size());
    }
}
