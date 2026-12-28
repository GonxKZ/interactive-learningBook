#include <print>
#include <string>
#include <utility>

struct Ficha {
    std::string nombre;
    int edad;
};

template <typename T, typename... Ts>
T construir(Ts&&... valores) {
    return T{std::forward<Ts>(valores)...};
}

int main() {
    std::string nombre = "Ana";
    Ficha una = construir<Ficha>(nombre, 31);
    std::println("{} {}, y queda «{}»", una.nombre, una.edad, nombre);
    Ficha otra = construir<Ficha>(std::move(nombre), 32);
    std::println("{} {}, y queda «{}»", otra.nombre, otra.edad, nombre);
}
