#include <contracts>
#include <cstdio>

// region: manejador
void handle_contract_violation(const std::contracts::contract_violation& fallo) {
    std::printf("[%s, línea %u] no se cumple: %s\n", fallo.location().function_name(),
                static_cast<unsigned>(fallo.location().line()), fallo.comment());
}
// endregion
