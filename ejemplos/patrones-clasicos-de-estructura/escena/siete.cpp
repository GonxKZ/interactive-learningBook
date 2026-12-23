#include "contar.hpp"

#include <print>
#include "arbol.hpp"
#include "plana.hpp"

int main() {
    std::println("Dibujo ocupa {} bytes, Grupo {} y Pieza {}", sizeof(Dibujo),
                 sizeof(Grupo), sizeof(Pieza));
    peticiones = 0, bytes_pedidos = 0;
    // region: siete
    auto casa = std::make_unique<Grupo>(100, 50);
    for (int i = 0; i < 2; ++i) {
        auto ventana = std::make_unique<Grupo>(20 * i, 10);
        ventana->hijos.push_back(std::make_unique<Dibujo>(0, 0));
        ventana->hijos.push_back(std::make_unique<Dibujo>(2, 2));
        casa->hijos.push_back(std::move(ventana));
    }
    // endregion
    std::println("con objetos    {:2} peticiones, {} bytes", peticiones,
                 bytes_pedidos);
    const long suma = casa->coloca(0, 0);

    peticiones = 0, bytes_pedidos = 0;
    // region: siete-plana
    std::vector<Pieza> plana{
        {-1, 100, 50, false},                                  // casa
        {0, 0, 10, false},  {1, 0, 0, true}, {1, 2, 2, true},  // ventana
        {0, 20, 10, false}, {4, 0, 0, true}, {4, 2, 2, true},  // ventana
    };
    // endregion
    std::println("en un array    {:2} petición, {} bytes", peticiones,
                 plana.size() * sizeof(Pieza));
    std::vector<Punto> en_pantalla;
    const bool una = coloca(plana, en_pantalla) == suma;
    const bool otra = coloca(plana, en_pantalla) == casa->coloca(0, 0);
    std::println("y para la pantalla, {} bytes que se usan en cada fotograma",
                 en_pantalla.size() * sizeof(Punto));
    std::println("colocan igual: {}, y en el fotograma siguiente: {}",
                 una ? "sí" : "no", otra ? "sí" : "no");
}
