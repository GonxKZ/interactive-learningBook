#include <print>

template <typename T, typename U>
struct Pareja {
    Pareja(T const& a, U const& b) : una(a), otra(b) {}
    T una;
    U otra;
};

#ifdef CON_GUIA
template <typename T, typename U>
Pareja(T, U) -> Pareja<T, U>;
#endif

int main() {
    Pareja pareja{1, "hola"};
    std::println("{} {}", pareja.una, pareja.otra);
}
