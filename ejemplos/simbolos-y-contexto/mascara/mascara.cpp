#include <print>

constexpr int leer = 1;
constexpr int escribir = 4;

int main() {
    int permisos = escribir;
    if (permisos & escribir == escribir) {
        std::println("puede escribir");
    } else {
        std::println("no puede escribir");
    }
    if ((permisos & escribir) == escribir) {
        std::println("puede escribir");
    }
    std::println("{}", (permisos & leer) == leer);
}
