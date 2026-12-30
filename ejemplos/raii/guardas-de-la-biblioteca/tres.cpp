#include <experimental/scope>
#include <print>
#include <stdexcept>

// region: tres
void probar(bool lanza) {
    std::experimental::scope_exit siempre{[] { std::println("  al salir"); }};
    std::experimental::scope_fail si_falla{[] { std::println("  porque ha fallado"); }};
    std::experimental::scope_success si_va_bien{[] { std::println("  porque ha ido bien"); }};
    if (lanza) throw std::runtime_error{"algo"};
}
// endregion

int main() {
    std::println("sin excepción");
    probar(false);
    std::println("con excepción");
    try {
        probar(true);
    } catch (const std::runtime_error&) {
    }
}
