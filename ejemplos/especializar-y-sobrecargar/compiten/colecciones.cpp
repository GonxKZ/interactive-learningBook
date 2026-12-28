#include <print>
#include <string>
#include <vector>

template <typename T>
void medir(std::vector<T> const& v) { std::println("{} elementos", v.size()); }

void medir(std::string const& s) { std::println("{} letras", s.size()); }

int main() {
    medir(std::vector{7, 9, 4});
    medir("Ana");
}
