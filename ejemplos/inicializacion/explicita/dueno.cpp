#include <memory>

std::unique_ptr<int> uno(new int{7});
std::unique_ptr<int> dos = new int{7};
