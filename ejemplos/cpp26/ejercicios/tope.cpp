#include <cstdio>
#include <limits>
#include <numeric>
#include <version>

// region: tope
#if __cpp_lib_saturation_arithmetic >= 202603
using std::saturating_add;
constexpr const char* de_quien = "la de N5050";
#elif __cpp_lib_saturation_arithmetic >= 202311
template <class T>
constexpr T saturating_add(T a, T b) { return std::add_sat(a, b); }
constexpr const char* de_quien = "la de la biblioteca, con el nombre viejo";
#else
template <class T>
constexpr T saturating_add(T a, T b) {
    T suma;
    if (!__builtin_add_overflow(a, b, &suma)) return suma;
    return b < 0 ? std::numeric_limits<T>::min() : std::numeric_limits<T>::max();
}
constexpr const char* de_quien = "una escrita aquí";
#endif
// endregion

static_assert(saturating_add<unsigned char>(250, 20) == 255);
static_assert(saturating_add<signed char>(-100, -100) == -128);
static_assert(saturating_add(3, 4) == 7);

int main() { std::printf("%d, con %s\n", saturating_add<unsigned char>(250, 20), de_quien); }
