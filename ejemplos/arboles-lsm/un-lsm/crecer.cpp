#include "lsm.hpp"
#include <print>

int main() {
    por_bloque = 4;
    Lsm niveles(Politica::niveles, 4), tamanos(Politica::tamanos, 4);
    std::println("{:26}{}", "por niveles", "por tamaños");
    for (Clave c = 1; c <= 32; ++c) {
        niveles.pon(c * 37 % 101, c);
        tamanos.pon(c * 37 % 101, c);
        if (c % 4 != 0) continue;
        for (const Lsm* lsm : {&niveles, &tamanos}) {
            std::string dibujo;
            for (const auto& nivel : lsm->niveles) {
                dibujo += "[";
                for (const Tabla& t : nivel)
                    dibujo += " " + std::to_string(t.entradas);
                dibujo += " ] ";
            }
            std::print("{:26}", dibujo);
        }
        std::println("");
    }
}
