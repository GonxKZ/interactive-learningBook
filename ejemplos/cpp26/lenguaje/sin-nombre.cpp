// una variable sin nombre, _|P2169R4|§6.4.1|__cpp_placeholder_variables
#include <mutex>

std::mutex saldos, avisos;

int main() {
    std::lock_guard _(saldos);
    std::lock_guard _(avisos);
}
