#include <array>
#include <optional>

std::optional<int> buscar(const std::array<int, 4> &casillas, int casilla) {
  for (int i = 0; i < 4; i++) {
    if (casillas[i] == casilla) return i;
  }
  return std::nullopt;
}
