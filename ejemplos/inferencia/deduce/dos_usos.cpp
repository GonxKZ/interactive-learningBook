#include <iostream>

int main() {
  auto igual = [](auto x) { return x; };
  std::cout << igual(1) << ' ' << std::boolalpha << igual(true) << '\n';
}
