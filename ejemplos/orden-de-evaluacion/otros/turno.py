nombres = iter(["Ada", "Blas"])


def siguiente():
    return next(nombres)


print("Python: " + siguiente() + " y " + siguiente())
