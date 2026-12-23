#include <cstdio>
#include <experimental/contract>

// region: manejador
void handle_contract_violation(const std::experimental::contract_violation& fallo) {
    std::printf("[%s, línea %u] no se cumple: %s\n", fallo.function_name().data(),
                static_cast<unsigned>(fallo.line_number()), fallo.comment().data());
}
// endregion
