#include <type_traits>

int n;                          // 1
int* p;                         // 2
int** pp;                       // 3
int a[3];                       // 4
int f(double);                  // 5
int* ap[3];                     // 6
int (*pa)[3];                   // 7
int* fp(double);                // 8
int (*pf)(double);              // 9
int (*tabla[4])(double);        // 10

using Tres = int[3];
using Funcion = int(double);

template <typename Uno, typename Otro>
constexpr bool igual = std::is_same_v<Uno, Otro>;

static_assert(igual<decltype(ap), std::add_pointer_t<int>[3]>);
static_assert(igual<decltype(pa), Tres*>);
static_assert(igual<decltype(fp), std::add_pointer_t<int>(double)>);
static_assert(igual<decltype(pf), Funcion*>);
static_assert(igual<decltype(tabla), std::add_pointer_t<Funcion>[4]>);
