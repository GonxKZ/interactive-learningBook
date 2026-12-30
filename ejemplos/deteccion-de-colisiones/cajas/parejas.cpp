#include <print>

#include "caja.hpp"

int main() {
    const std::vector<Caja> cajas = barrio(9000, 1);
    // region: todas
    long pruebas = 0;
    long solapadas = 0;
    for (std::size_t i = 0; i < cajas.size(); ++i)
        for (std::size_t j = i + 1; j < cajas.size(); ++j) {
            ++pruebas;
            solapadas += solapan(cajas[i], cajas[j]);
        }
    // endregion
    std::println("cosas:            {:>10}", cajas.size());
    std::println("parejas probadas: {:>10}", pruebas);
    std::println("cajas solapadas:  {:>10}", solapadas);
    std::println("una de cada:      {:>10}", pruebas / solapadas);
    std::println("a 60 pasos por segundo tocan a {:.2f} ns por pareja",
                 1e9 / 60 / static_cast<double>(pruebas));
}
