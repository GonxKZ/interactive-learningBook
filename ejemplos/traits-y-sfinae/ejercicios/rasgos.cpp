#include <type_traits>

template <typename T>
struct QuitarConst { using type = T; };
template <typename T>
struct QuitarConst<T const> { using type = T; };

template <typename T>
struct QuitarReferencia { using type = T; };
template <typename T>
struct QuitarReferencia<T&> { using type = T; };
template <typename T>
struct QuitarReferencia<T&&> { using type = T; };

template <typename T>
using Limpio = typename QuitarConst<typename QuitarReferencia<T>::type>::type;
template <typename T>
using AlReves = typename QuitarReferencia<typename QuitarConst<T>::type>::type;

static_assert(std::is_same_v<Limpio<int const&>, int>);
static_assert(std::is_same_v<Limpio<int&&>, int>);
static_assert(std::is_same_v<Limpio<int const*>, int const*>);
static_assert(std::is_same_v<AlReves<int const&>, int const>);

int main() {}
