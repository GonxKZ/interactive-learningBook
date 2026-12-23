#pragma once
#include "formas.hpp"
#include <memory>
#include <vector>

using Formas = std::vector<std::unique_ptr<Forma>>;
[[gnu::noinline]] double suma_de_areas(const Formas& formas);
