// Diez transacciones a la vez cogen cerrojos de uno en uno, al azar.
// Se cuenta cuántas acaban en un ciclo de esperas.
#include <print>
#include <random>
#include <vector>

constexpr int filas = 15'000, a_la_vez = 10;
constexpr long cerrojos = 100'000'000;

double ciclos_por_millon(int tamano, std::mt19937_64& azar) {
  std::vector<int> dueno(filas, -1), espera(a_la_vez, -1);
  std::vector<std::vector<int>> suyas(a_la_vez);
  auto parada = [&](int t) { return espera[t] != -1 && dueno[espera[t]] != -1; };
  const long total = cerrojos / tamano;
  long hechas = 0, ciclos = 0;
  while (hechas < total) {
    const int yo = static_cast<int>(azar() % a_la_vez);
    if (parada(yo)) continue;
    const int fila = espera[yo] != -1 ? espera[yo] : static_cast<int>(azar() % filas);
    espera[yo] = -1;
    if (dueno[fila] != -1 && dueno[fila] != yo) {
      espera[yo] = fila;
      int otra = dueno[fila];
      while (otra != yo && parada(otra)) otra = dueno[espera[otra]];
      if (otra != yo) continue;  // espera, y no hay ningún ciclo
      espera[yo] = -1;
      ++ciclos;
    } else {
      if (dueno[fila] == -1) suyas[yo].push_back(fila);
      dueno[fila] = yo;
      if (static_cast<int>(suyas[yo].size()) < tamano) continue;
    }
    for (int suya : suyas[yo]) dueno[suya] = -1;  // confirma o aborta
    suyas[yo].clear();
    ++hechas;
  }
  return 1e6 * static_cast<double>(ciclos) / static_cast<double>(hechas);
}

int main() {
  std::mt19937_64 azar{1987};
  std::println("cerrojos  interbloqueos por millón  veces la anterior");
  double antes = 0;
  for (int tamano : {10, 20, 40}) {
    const double ahora = ciclos_por_millon(tamano, azar);
    std::println("{:8}{:26.0f}{:>19}", tamano, ahora,
                 antes > 0 ? std::format("{:.0f}", ahora / antes) : "");
    antes = ahora;
  }
}
