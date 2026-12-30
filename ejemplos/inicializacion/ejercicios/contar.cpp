#include <print>
#include <string>
#include <vector>

int main() {
    std::string a(3, 'x');
    std::string b{3, 'x'};
    std::vector<int> c(3);
    std::vector<int> d{3};
    std::vector<std::string> e{3};
    std::vector<std::string> f{3, "x"};
    std::vector<std::string> g{"3", "x"};
    std::print("{} {} ", a.size(), b.size());
    std::print("{} {} ", c.size(), d.size());
    std::println("{} {} {}", e.size(), f.size(), g.size());
}
