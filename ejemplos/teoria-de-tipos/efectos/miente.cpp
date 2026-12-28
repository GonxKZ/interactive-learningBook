#include <print>
#include <stdexcept>

void callada() noexcept {
    throw std::runtime_error{"no era verdad"};
}

int main() {
    try {
        callada();
    } catch (std::exception const& e) {
        std::println("recogida: {}", e.what());
    }
}
