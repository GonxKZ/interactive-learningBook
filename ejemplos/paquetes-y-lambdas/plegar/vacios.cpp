#include <print>

bool todos(auto... n) { return (... && n); }
bool alguno(auto... n) { return (... || n); }
int suma(auto... n) { return (0 + ... + n); }

int main() {
    std::println("{} {} {}", todos(), alguno(), suma());
}
