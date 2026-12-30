#include <print>
#include <stdexcept>

int leer(int linea) {
    if (linea < 0) throw std::out_of_range("no hay esa línea");
    return linea;
}

int leer_seguro(int linea) noexcept { return leer(linea); }

void probar(int (*lector)(int)) {
    try {
        lector(-1);
    } catch (const std::out_of_range& error) {
        std::println(stderr, "recogido: {}", error.what());
    }
}

int main() {
    std::println(stderr, "{} {}", noexcept(leer(3)),
                 noexcept(leer_seguro(3)));
    probar(leer);
    probar(leer_seguro);
    std::println(stderr, "fin");
}
