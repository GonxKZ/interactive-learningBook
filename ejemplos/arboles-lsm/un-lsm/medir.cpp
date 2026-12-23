#include "lsm.hpp"
#include <print>
#include <random>
#include <string_view>

using Lista = std::vector<Clave>;

// La cuenta en la mitad alta de la clave y la hora en la baja.
Lista un_millon_de_movimientos() {
    std::mt19937_64 azar(1995);
    Lista claves;
    for (Clave hora = 0; hora < 1'000'000; ++hora)
        claves.push_back((azar() % 100'000'000) << 32 | hora);
    return claves;
}

long bloques_al_buscar(const Lsm& lsm, const Lista& claves) {
    std::mt19937_64 azar(7);
    bloques.leidos = 0;
    for (int i = 0; i < 10'000; ++i)
        lsm.busca(claves[azar() % claves.size()]);
    return bloques.leidos;
}

int main(int, char** que) {
    const Lista claves = un_millon_de_movimientos();
    Lista otras = claves;  // con una hora que no ha llegado
    for (Clave& c : otras) c |= 0x8000'0000;

    for (auto politica : {Politica::niveles, Politica::tamanos}) {
        bloques = {};
        Lsm lsm(politica, 16'384);
        for (Clave c : claves) lsm.pon(c, 1);
        const bool niveles = politica == Politica::niveles;
        std::println("por {}:", niveles ? "niveles" : "tamaños");

        if (std::string_view(que[1]) == "escribir") {
            std::println("  {} bloques leídos, {} escritos",
                         bloques.leidos, bloques.escritos);
            for (std::size_t n = 0; n < lsm.niveles.size(); ++n) {
                std::print("  nivel {}:", n + 1);
                for (const Tabla& t : lsm.niveles[n])
                    std::print(" {}", t.entradas);
                std::println("");
            }
        } else {
            for (bool filtros : {false, true}) {
                con_filtros = filtros;
                std::println("  {} filtros: {} si están, {} si no están",
                             filtros ? "con" : "sin",
                             bloques_al_buscar(lsm, claves),
                             bloques_al_buscar(lsm, otras));
            }
        }
    }
}
