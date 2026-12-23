#include "bucle.hpp"
#include "tarea.hpp"
#include <print>
#include <string>

// region: tareas
struct producto {
    std::string nombre;
    int euros;
    int tarda;  // lo que la tienda tarda en contestar, en milisegundos
};

tarea<int> pregunta(bucle &reloj, producto p) {
    std::println("{:>3} ms  pregunta por el {}", reloj.ahora(), p.nombre);
    co_await reloj.duerme(p.tarda);
    std::println("{:>3} ms  contestan: el {}, a {} euros", reloj.ahora(), p.nombre, p.euros);
    co_return p.euros;
}

tarea<int> compra(bucle &reloj, std::string quien, producto uno, producto otro) {
    int total = co_await pregunta(reloj, uno);
    total += co_await pregunta(reloj, otro);
    std::println("{:>3} ms  {} paga {} euros", reloj.ahora(), quien, total);
    co_return total;
}

int main() {
    bucle reloj;
    auto ana = compra(reloj, "Ana", {"pan", 2, 30}, {"queso", 9, 30});
    auto luis = compra(reloj, "Luis", {"té", 4, 20}, {"azúcar", 1, 20});
    ana.empieza();
    luis.empieza();
    reloj.corre();
}
// endregion
