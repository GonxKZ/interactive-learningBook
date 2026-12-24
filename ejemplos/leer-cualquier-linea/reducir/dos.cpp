#include <initializer_list>
#include <memory>
#include <utility>

std::initializer_list<std::unique_ptr<int>> l{std::make_unique<int>(1)};
std::unique_ptr<int> p = std::move(*l.begin());
