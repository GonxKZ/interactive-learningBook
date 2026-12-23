#include <utility>

struct Maleta;
void facturar(Maleta&);
void facturar(Maleta&&);

template <typename T>
void mostrador(T&& maleta) { facturar(std::forward<T>(maleta)); }

void con_variable(Maleta& mia) { mostrador(mia); }
void con_temporal(Maleta&& suya) { mostrador(std::move(suya)); }
