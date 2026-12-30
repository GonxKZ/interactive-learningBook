#include <vector>

auto por_valor(std::vector<int>& v, int i) { return v[i]; }

void cambiar(std::vector<int>& notas) { por_valor(notas, 0) = 10; }
