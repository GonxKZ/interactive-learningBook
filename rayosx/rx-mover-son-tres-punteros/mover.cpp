#include <utility>
#include <vector>

std::vector<double> quedarse(std::vector<double>& v) {
    return std::move(v);
}

int&& moldear(int& x) {
    return std::move(x);
}
