def nacimientos(agenda):
    return [persona[1] for persona in agenda]

def media(numeros):
    return sum(numeros) / len(numeros)

agenda = [("Ada", 1815), ("Blaise", 1623), "Charles"]
print(media(nacimientos(agenda)))
