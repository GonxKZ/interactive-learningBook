#include <algorithm>
#include <cstdio>
#include <string>
#include <vector>

int main() {
    std::vector<std::string> nombres{"Stepanov", "Lee", "Koenig"};
    std::sort(nombres.begin(), nombres.end(),
              [](const std::string& a, const std::string& b) {
                  return a.size() < b.size();
              });
    for (const auto& nombre : nombres) std::puts(nombre.c_str());
}
