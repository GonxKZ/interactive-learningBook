#include <iostream>
#include <string>
#include <vector>

// region: ultimo
template <class T>
T ultimo(const std::vector<T> &v) { return v[v.size() - 1]; }
// endregion

int main() {
  std::cout << ultimo(std::vector{1, 2, 3}) << ' ' << ultimo(std::vector{1.5, 2.5}) << ' '
            << ultimo(std::vector<std::string>{"a", "b"}) << '\n';
}
