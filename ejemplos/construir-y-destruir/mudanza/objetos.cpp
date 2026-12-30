#include <memory>
#include <new>
#include <print>
#include <string>

int main() {
    auto* vieja = static_cast<std::string*>(operator new(sizeof(std::string)));
    std::construct_at(vieja, "hola");

    auto* nueva = static_cast<std::string*>(operator new(sizeof(std::string)));
    std::construct_at(nueva, *vieja);
    std::destroy_at(vieja);
    operator delete(vieja);

    char primera = (*nueva)[0];
    std::println("empieza por {}", primera);
    std::destroy_at(nueva);
    operator delete(nueva);
}
