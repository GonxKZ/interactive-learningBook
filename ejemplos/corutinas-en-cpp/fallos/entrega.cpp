#include "tarea.hpp"
#include <print>
#include <stdexcept>
#include <string>

// region: entrega
tarea<int> lee_puerto(std::string texto) {
    std::println("  leo «{}»", texto);
    co_return std::stoi(texto);  // lanza si no hay ningún número
}

tarea<int> conecta(std::string texto) {
    try {
        co_return co_await lee_puerto(texto);
    } catch (const std::invalid_argument &) {
        std::println("  no vale. Uso el 8080");
    }
    co_return 8080;
}
// endregion

// region: principal
int main() {
    for (const char *texto : {"443", "ochenta"}) {
        auto t = conecta(texto);
        t.empieza();
        std::println("puerto {}", t.await_resume());
    }
}
// endregion
