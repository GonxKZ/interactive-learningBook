#include <initializer_list>

auto a{1, 2};
auto b = {1, 2.5};

template <class T> void ver(T);
void probar() { ver({1, 2}); }
