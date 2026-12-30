#include <print>
#include <type_traits>

template <typename T>
struct QuitarPuntero { using type = T; };
template <typename T>
struct QuitarPuntero<T*> { using type = T; };
#ifdef OTRA_MAS
template <typename T>
struct QuitarPuntero<T* const> { using type = T; };
#endif

int main() {
    int n = 7;
    int* const fijo = &n;
    using Suyo = QuitarPuntero<decltype(fijo)>::type;
    std::println("{}", std::is_same_v<Suyo, int>);
    std::println("{}", std::is_same_v<std::remove_pointer_t<decltype(fijo)>, int>);
}
