#include <print>
#include "nave.hpp"

int en_el_panel(Nave* nave);
int en_el_aviso(Nave* nave);

int main() {
    Nave nave;
    std::println("panel: {}", en_el_panel(&nave));
    std::println("aviso: {}", en_el_aviso(&nave));
}
