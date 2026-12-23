#include <memory>
#include <print>

void guardar(std::unique_ptr<int> ficha) {
    std::println("guardada la {}", *ficha);
}

int main() {
    auto ficha = std::make_unique<int>(7);
    guardar(std::move(ficha));
    std::println("{}", ficha == nullptr ? "me he quedado sin ficha" : "todavía la tengo");
}
