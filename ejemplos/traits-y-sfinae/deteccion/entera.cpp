#include <type_traits>
#include <utility>

template <typename T, typename = void>
struct TieneClear : std::false_type {
    static_assert(sizeof(T) > 0);
};
template <typename T>
struct TieneClear<T, std::void_t<decltype(std::declval<T&>().clear())>> : std::true_type {};

struct Carta;
bool antes = TieneClear<Carta>::value;
