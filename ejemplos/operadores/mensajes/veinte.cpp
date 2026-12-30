#include <iostream>

// region: tipos
namespace n {
#ifdef AMIGOS
#define TIPO(T) \
    struct T { friend std::ostream& operator<<(std::ostream& s, const T&) { return s; } };
#else
#define TIPO(T) \
    struct T {}; \
    std::ostream& operator<<(std::ostream& s, const T&) { return s; }
#endif
TIPO(T01) TIPO(T02) TIPO(T03) TIPO(T04) TIPO(T05) TIPO(T06) TIPO(T07)
TIPO(T08) TIPO(T09) TIPO(T10) TIPO(T11) TIPO(T12) TIPO(T13) TIPO(T14)
TIPO(T15) TIPO(T16) TIPO(T17) TIPO(T18) TIPO(T19) TIPO(T20)

struct Olvidado {};
}

int main() { std::cout << n::Olvidado{}; }
// endregion
