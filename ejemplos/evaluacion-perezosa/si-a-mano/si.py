# region: a-mano
def si(condicion, entonces, si_no):
    return entonces if condicion else si_no

def factorial(n):
    return si(n == 0, 1, n * factorial(n - 1))
# endregion

# region: esperando
def si_hace_falta(condicion, entonces, si_no):
    return entonces() if condicion else si_no()

def factorial_que_acaba(n):
    return si_hace_falta(n == 0, lambda: 1, lambda: n * factorial_que_acaba(n - 1))
# endregion

try:
    print("con si, factorial(5) da", factorial(5))
except RecursionError as error:
    print("con si, factorial(5) da", type(error).__name__)
print("con si_hace_falta da", factorial_que_acaba(5))
