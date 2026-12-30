#include <type_traits>

template <bool Condicion, typename T = void>
struct SiPasa {};
template <typename T>
struct SiPasa<true, T> {
    using type = T;
};

static_assert(std::is_same_v<SiPasa<true, int>::type, int>);
#ifdef FALSO
using Nada = SiPasa<false, int>::type;
#endif

int main() {}
