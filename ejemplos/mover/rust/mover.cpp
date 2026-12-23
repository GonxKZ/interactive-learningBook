#include <iostream>
#include <string>
#include <utility>

// region: usar
int main() {
    std::string a = "Ada";
    std::string b = std::move(a);
    std::cout << b << '\n';
    std::cout << a << '\n';
}
// endregion
