#include <iostream>
#include <vector>

struct Particula {
  double x;
  double masa;
};

int main() {
  std::vector<Particula> todas = {{0, 1.5}, {3, 2}, {8, 0.5}};
  double suma = 0;
  for (const Particula &una : todas) {
    suma += una.masa;
  }
  std::cout << suma << '\n';
}
