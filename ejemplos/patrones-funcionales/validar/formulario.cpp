#include <print>
#include <utility>

#include "validos.hpp"

struct Formulario {
    std::string_view nombre, edad, kilometros, telefono;
};

// region: atadas
Valido<Inscripcion> atadas(const Formulario& f) {
    return nombre(f.nombre).and_then([&](std::string n) {
        return entre("la edad", f.edad, 14, 99).and_then([&](int e) {
            return entre("la distancia", f.kilometros, 5, 42)
                .and_then([&](int k) {
                    return telefono(f.telefono).transform([&](std::string t) {
                        return Inscripcion{std::move(n), e, k, std::move(t)};
                    });
                });
        });
    });
}
// endregion

// region: junta
// Los cálculos llegan hechos. Si todos dan algo, `f` lo junta. Si no, se
// juntan las quejas.
template <class F, class... T>
auto junta(F f, Valido<T>... partes) -> Valido<decltype(f(*partes...))> {
    if ((partes.has_value() && ...)) return f(*std::move(partes)...);
    Quejas todas;
    const auto recoge = [&](auto& parte) {
        if (!parte) todas.append_range(std::move(parte.error()));
    };
    (recoge(partes), ...);
    return std::unexpected{std::move(todas)};
}
// endregion

// region: juntas
Valido<Inscripcion> juntas(const Formulario& f) {
    return junta(
        [](std::string n, int e, int k, std::string t) {
            return Inscripcion{std::move(n), e, k, std::move(t)};
        },
        nombre(f.nombre), entre("la edad", f.edad, 14, 99),
        entre("la distancia", f.kilometros, 5, 42), telefono(f.telefono));
}
// endregion

void ensena(const char* como, const Valido<Inscripcion>& x) {
    if (x) {
        std::println("{}: {}, {} años, {} km", como, x->nombre, x->edad,
                     x->kilometros);
        return;
    }
    std::println("{}:", como);
    for (const std::string& queja : x.error()) std::println("  {}", queja);
}

int main() {
    // region: usa
    const Formulario mal{"", "doce", "420", "60012"};
    ensena("atadas", atadas(mal));
    ensena("juntas", juntas(mal));
    // endregion
    ensena("juntas", juntas({"Ana", "34", "10", "600123456"}));
    std::println("un Valido<int> ocupa {} bytes", sizeof(Valido<int>));
}
