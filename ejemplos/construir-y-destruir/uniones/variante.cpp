#include <print>
#include <string>
#include <variant>

int main() {
    std::variant<int, std::string> dato = 7;
    std::println("número: {}", std::get<int>(dato));
    dato = "setenta y siete mil millones";
    std::println("texto: {}", std::get<std::string>(dato));
    try {
        std::println("número: {}", std::get<int>(dato));
    } catch (const std::bad_variant_access& e) {
        std::println("lanza {}", e.what());
    }
    std::println("{} bytes", sizeof dato);
}
