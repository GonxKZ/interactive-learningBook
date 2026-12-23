#include <type_traits>

template <class U> U por_valor(U);
template <class U> U const& por_referencia(U const&);
template <class U> U* por_puntero(U*);

const int limite = 10;
int datos[3]{4, 6, 8};

auto a = limite;
auto const& b = limite;
auto* c = datos;

static_assert(std::is_same_v<decltype(a), decltype(por_valor(limite))>);
static_assert(std::is_same_v<decltype(b), decltype(por_referencia(limite))>);
static_assert(std::is_same_v<decltype(c), decltype(por_puntero(datos))>);

int main() {}
