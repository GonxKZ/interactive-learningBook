#include <print>
#include <string>
#include <type_traits>

// En una sola función.
template <typename T>
std::size_t con_if(T const& x) {
    if constexpr (std::is_arithmetic_v<T>) return sizeof(x);
    else return x.size() * sizeof(x[0]);
}

// En dos que se retiran por turnos.
template <typename T, std::enable_if_t<std::is_arithmetic_v<T>, int> = 0>
std::size_t con_enable_if(T const& x) { return sizeof(x); }
template <typename T, std::enable_if_t<!std::is_arithmetic_v<T>, int> = 0>
std::size_t con_enable_if(T const& x) { return x.size() * sizeof(x[0]); }

// En dos que se distinguen por un objeto vacío.
template <typename T>
std::size_t con_etiqueta(T const& x, std::true_type) { return sizeof(x); }
template <typename T>
std::size_t con_etiqueta(T const& x, std::false_type) { return x.size() * sizeof(x[0]); }
template <typename T>
std::size_t con_etiqueta(T const& x) { return con_etiqueta(x, std::is_arithmetic<T>{}); }

// En dos, y una de ellas pide algo.
template <typename T>
concept Numero = std::is_arithmetic_v<T>;
template <typename T>
std::size_t con_concepto(T const& x) { return x.size() * sizeof(x[0]); }
template <Numero T>
std::size_t con_concepto(T const& x) { return sizeof(x); }

#ifdef MIRAR
std::size_t uno(double x) { return con_if(x); }
std::size_t dos(double x) { return con_enable_if(x); }
std::size_t tres(double x) { return con_etiqueta(x); }
std::size_t cuatro(double x) { return con_concepto(x); }
#else
int main() {
    std::string s = "hola";
    std::println("{} {}", con_if(7.0), con_if(s));
    std::println("{} {}", con_enable_if(7.0), con_enable_if(s));
    std::println("{} {}", con_etiqueta(7.0), con_etiqueta(s));
    std::println("{} {}", con_concepto(7.0), con_concepto(s));
}
#endif
