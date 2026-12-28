// Las cuatro maletas del instrumento, por los cinco parámetros y entregadas de las tres maneras.
#include <print>
#include <string>
#include <string_view>
#include <type_traits>
#include <utility>

std::string pasado;

struct Maleta {
    Maleta() = default;
    Maleta(Maleta const&) { pasado += "copia"; }
    Maleta(Maleta&&) noexcept { pasado += "mueve"; }
};

void facturar(Maleta) {}

template <typename T>
std::string nombre() {
    using Suelta = std::remove_reference_t<T>;
    std::string dice = std::is_const_v<Suelta> ? "Maleta const" : "Maleta";
    return dice + (std::is_lvalue_reference_v<T> ? "&" : std::is_rvalue_reference_v<T> ? "&&" : "");
}

std::string lo_que_ha_pasado() { return std::exchange(pasado, ""); }

// `M` es el tipo del parámetro, y `maleta` está dentro de la función como estaría él, con su nombre.
template <typename T, typename M>
void dentro(std::remove_reference_t<M>& maleta) {
    std::string al_entrar = lo_que_ha_pasado();
    std::print("{} | {} | {}", nombre<T>(), nombre<M>(), al_entrar.empty() ? "nada" : al_entrar);
    facturar(maleta);
    std::print(" | {}", lo_que_ha_pasado());
    if constexpr (requires { facturar(std::forward<T>(maleta)); }) {
        facturar(std::forward<T>(maleta));
        std::print(" | {}", lo_que_ha_pasado());
    } else {
        std::print(" | no compila");
    }
    facturar(std::move(maleta));
    std::println(" | {}", lo_que_ha_pasado());
}

template <typename Recibe, typename Da>
void prueba(std::string_view cual, Recibe recibe, Da da) {
    std::print("{} | ", cual);
    if constexpr (requires { recibe(da()); }) recibe(da());
    else std::println("no entra");
}

template <typename Recibe>
void con_las_cuatro(std::string_view parametro, Recibe recibe) {
    static Maleta azul;
    static Maleta const fija;
    std::println("{}", parametro);
    prueba("azul", recibe, []() -> Maleta& { return azul; });
    prueba("fija", recibe, []() -> Maleta const& { return fija; });
    prueba("temporal", recibe, []() -> Maleta { return {}; });
    prueba("movida", recibe, []() -> Maleta&& { return std::move(azul); });
}

int main() {
    con_las_cuatro("T", []<typename T>(T maleta) -> void { dentro<T, T>(maleta); });
    con_las_cuatro("T&", []<typename T>(T& maleta) -> void { dentro<T, T&>(maleta); });
    con_las_cuatro("T const&", []<typename T>(T const& maleta) -> void { dentro<T, T const&>(maleta); });
    con_las_cuatro("T&&", []<typename T>(T&& maleta) -> void { dentro<T, T&&>(maleta); });
    con_las_cuatro("T const&&", []<typename T>(T const&& maleta) -> void { dentro<T, T const&&>(maleta); });
}
