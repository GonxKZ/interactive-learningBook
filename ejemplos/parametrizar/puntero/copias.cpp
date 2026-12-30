#include <print>
#include <string>

int maximo(int a, int b) { return a < b ? b : a; }
double maximo(double a, double b) { return a < b ? b : a; }
std::string maximo(std::string a, std::string b) { return a < b ? b : a; }

int main() {
    std::println("{} {} {}", maximo(3, 7), maximo(2.5, 1.5), maximo(std::string("Ana"), std::string("Zoe")));
}
