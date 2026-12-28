#include <print>

#include "informe.hpp"

int main() {
    Informe uno("junio");
    uno.apuntar(7);
    uno.apuntar(10);
    std::println("{} en {} bytes", uno.media(), sizeof uno);
}
