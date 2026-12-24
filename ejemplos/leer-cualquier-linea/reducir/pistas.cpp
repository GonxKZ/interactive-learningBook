#include <memory>
#include <print>
#include <string>
#include <vector>

struct Pista {
    std::string nombre;
    int segundos;
};

std::vector<std::unique_ptr<Pista>> cargar() {
    return {std::make_unique<Pista>("Intro", 40),
            std::make_unique<Pista>("Final", 95)};
}

int main() {
    for (auto const& pista : cargar())
        std::println("{} {}", pista->nombre, pista->segundos);
}
