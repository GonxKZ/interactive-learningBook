#include <concepts>
#include <type_traits>

template <typename T>
concept ConConcepto = requires { std::integral<T>; };

template <typename T>
concept ConRasgo = requires { std::is_integral_v<T>; };

static_assert(ConConcepto<double> && ConRasgo<double>);
