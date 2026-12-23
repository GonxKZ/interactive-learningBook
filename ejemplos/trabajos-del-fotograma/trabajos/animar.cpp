#include "trabajos.hpp"

// region: animar
void animar_todos(Sistema& s, int objetos) {
    Contador c;
    std::vector<Trabajo> trabajos;
    for (int i = 1; i <= objetos; ++i)
        trabajos.push_back({[&s, i] {
            std::println("fibra {}: anima el objeto {}",
                         s.fibra_actual(), i);
        }});
    std::println("fibra {}: lanza {} trabajos y espera", s.fibra_actual(),
                 objetos);
    s.lanzar(std::move(trabajos), c);
    s.esperar(c);
    std::println("fibra {}: sigue, están todos", s.fibra_actual());
}
// endregion

int main() {
    Sistema s{1, 8};
    s.correr([&] { animar_todos(s, 5); });
}
