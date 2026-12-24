#include <memory>
#include <vector>

std::vector<std::unique_ptr<int>> v{std::make_unique<int>(1)};
