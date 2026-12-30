#include <cstring>
#include <new>
#include <print>
#include <string>

int main() {
    auto* vieja = static_cast<std::string*>(operator new(sizeof(std::string)));
    new (vieja) std::string{"hola"};

    auto* nueva = static_cast<std::string*>(operator new(sizeof(std::string)));
    std::memcpy(static_cast<void*>(nueva), vieja, sizeof(std::string));
    operator delete(vieja);

    char primera = (*nueva)[0];
    std::println("empieza por {}", primera);
    nueva->~basic_string();
    operator delete(nueva);
}
