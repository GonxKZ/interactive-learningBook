#include "contar.hpp"

#include <print>
#include <vector>
#include "plantillas.hpp"
#include "virtuales.hpp"

int main() {
    std::vector<std::uint8_t> todo(1000);
    std::uint8_t* disco = todo.data();
    peticiones = 0, bytes_pedidos = 0;
    // region: apilar
    std::unique_ptr<Salida> salida = std::make_unique<EnMemoria>(disco);
    salida = std::make_unique<ConClave>(std::move(salida));
    salida = std::make_unique<ConSuma>(std::move(salida));
    salida = std::make_unique<ConCuenta>(std::move(salida));
    // endregion
    std::println("virtual    {} peticiones, {} bytes", peticiones, bytes_pedidos);
    peticiones = 0;
    // region: directa
    Cuenta<Suma<Clave<EnMemoriaDirecta>>> directa{
        {{EnMemoriaDirecta{disco}}}};
    // endregion
    std::println("plantilla  {} peticiones, {} bytes", peticiones,
                 sizeof directa);
}
