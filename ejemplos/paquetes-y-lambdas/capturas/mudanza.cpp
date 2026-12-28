#include <memory>
#include <print>

int main() {
    auto carta = std::make_unique<int>(7);
    auto leer = [c = std::move(carta)] { return *c; };
    std::println("{}, y carta está vacía: {}", leer(), carta == nullptr);
}
