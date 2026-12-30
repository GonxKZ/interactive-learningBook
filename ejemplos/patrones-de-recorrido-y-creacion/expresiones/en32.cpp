// Los nodos de Nystrom, tal como están en su capítulo, en 32 bits.
struct Expression {
    virtual ~Expression() {}
    virtual double evaluate() = 0;
};
template <class Num>
struct NumberExpression : Expression {
    double evaluate() override { return value_; }
    Num value_;
};
struct AdditionExpression : Expression {
    double evaluate() override {
        return left_->evaluate() + right_->evaluate();
    }
    Expression* left_;
    Expression* right_;
};

// region: cuenta
// (1 + 2) * (3 - 4) son cuatro números y tres operaciones.
template <class Num>
constexpr auto bytes = 4 * sizeof(NumberExpression<Num>) +
                       3 * sizeof(AdditionExpression);
static_assert(sizeof(void*) == 4);
static_assert(bytes<float> == 68);
static_assert(bytes<double> == 84);
// endregion
