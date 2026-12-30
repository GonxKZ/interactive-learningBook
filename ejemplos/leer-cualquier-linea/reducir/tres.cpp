#include <memory>
#include <utility>

std::unique_ptr<int> const a = std::make_unique<int>(1);
std::unique_ptr<int> b = std::move(a);
