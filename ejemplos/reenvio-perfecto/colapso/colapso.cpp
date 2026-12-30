#include <type_traits>

using Una = int&;
using Dos = int&&;

static_assert(std::is_same_v<Una&, int&>);
static_assert(std::is_same_v<Una&&, int&>);
static_assert(std::is_same_v<Dos&, int&>);
static_assert(std::is_same_v<Dos&&, int&&>);

int nota = 7;
int& otra = nota;
static_assert(std::is_same_v<decltype(otra)&&, int&>);

#ifdef A_MANO
int& && mala = nota;
#endif

int main() {}
