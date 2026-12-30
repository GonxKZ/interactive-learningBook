#include <print>

template <typename T>
constexpr bool grande() { return sizeof(typename T::tipo) > 4; }

template <typename T>
concept TieneTipo = requires { typename T::tipo; };
template <typename T>
concept Protegido = TieneTipo<T> && grande<T>();
template <typename T>
concept Suelto = grande<T>();

int main() {
    std::println("{}", Protegido<int>);
#ifdef SUELTO
    std::println("{}", Suelto<int>);
#endif
}
