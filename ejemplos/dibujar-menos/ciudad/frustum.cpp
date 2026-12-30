#include <print>

#include "ciudad.hpp"

int main() {
    const std::vector<Objeto> ciudad = levanta();
    std::println("{:<24}{:>8}{:>8}{:>8}", "", "quedan", "cajas", "planos");
    for (const auto& [nombre, camara] : {std::pair{"desde la calle", en_la_calle()}, std::pair{"desde el aire", en_el_aire()}}) {
        std::println("{}", nombre);
        const std::array<Plano, 6> planos = camara.planos();
        Cuenta n;
        int quedan = 0;
        for (const Objeto& o : ciudad) {
            unsigned pueden = 0b111111;
            if (contra(o.caja(), planos, pueden, n) != Donde::fuera) ++quedan;
        }
        std::println("  {:<22}{:>8}{:>8}{:>8}", "objeto a objeto", quedan, n.cajas, n.planos);
        for (const int hoja : {1, 4, 64}) {
            const Arbol arbol{ciudad, hoja};
            Cuenta m;
            quedan = 0;
            dentro(arbol, ciudad, planos, m, [&](int) { ++quedan; });
            std::println("  {:<22}{:>8}{:>8}{:>8}", std::format("árbol, hojas de {}", hoja), quedan, m.cajas, m.planos);
        }
    }
}
