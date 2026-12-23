def avisa(cola):
    if cola > 100:
        return 'van ' + cola + ' en la cola'
    return 'van pocos'

print(avisa(3))
print(avisa(300))
