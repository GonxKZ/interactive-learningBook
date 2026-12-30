#include <type_traits>

template <typename T>
int cuenta_atras(T const& desde) {
    std::remove_cvref<decltype(desde)> quedan = desde;
    return quedan - 1;
}

int main() { return cuenta_atras(7); }
