#include <optional>
#include <print>

int main() {
    std::optional<bool> acepta = false;   // ha contestado que no
    if (acepta)
        std::println("ha aceptado");
    else
        std::println("no ha aceptado");
}
