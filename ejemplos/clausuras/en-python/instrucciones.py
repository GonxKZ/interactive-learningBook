import dis

def recuerda(n):
    def suma(x):
        return x + n
    return suma

print("recuerda")
dis.dis(recuerda, depth=0)
print("suma")
dis.dis(recuerda(1))
