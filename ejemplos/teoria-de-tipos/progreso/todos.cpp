#include "lenguaje.hpp"
#include <print>
#include <vector>

// Un piso más: todo lo que se puede formar con los términos de abajo.
std::vector<Ref> otro_piso(std::vector<Ref> const& abajo) {
    std::vector<Ref> todos{crear(Numero{1}), crear(Logico{true}), crear(Logico{false})};
    for (Ref const& a : abajo)
        for (Ref const& b : abajo) {
            todos.push_back(crear(Suma{a, b}));
            todos.push_back(crear(Menor{a, b}));
            for (Ref const& c : abajo) todos.push_back(crear(Si{a, b, c}));
        }
    return todos;
}

int main() {
    std::vector<Ref> const terminos = otro_piso(otro_piso(otro_piso({})));
    for (bool mirar_no : {true, false}) {
        int con_tipo = 0, atascados = 0, cambian = 0, sin_tipo = 0, acaban = 0;
        for (Ref t : terminos) {
            auto const antes = tipo(t, mirar_no);
            bool igual = true;
            while (auto despues = paso(t)) {
                t = *despues;
                igual = igual && tipo(t, mirar_no) == antes;
            }
            ++(antes ? con_tipo : sin_tipo);
            if (antes) {
                atascados += !es_valor(t);
                cambian += !igual;
            } else {
                acaban += es_valor(t);
            }
        }
        std::println("{} programas", terminos.size());
        std::println("  con tipo {}: se atascan {}, cambian de tipo {}", con_tipo, atascados, cambian);
        std::println("  sin tipo {}: acaban bien {}", sin_tipo, acaban);
    }
}
