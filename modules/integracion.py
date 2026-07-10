"""
Módulo: Integración Numérica
Métodos: Regla del Trapecio, Regla de Simpson, Áreas de Regiones Planas
Basado en la notación del curso Métodos Numéricos - UNTELS
"""
import sympy as sp

x = sp.symbols('x')


def _parse_funcion(expr_str):
    """Convierte un string tipo '3*x + sen(x) - exp(x)' en una función evaluable."""
    expr = sp.sympify(expr_str, locals={
        "sen": sp.sin, "sin": sp.sin, "cos": sp.cos, "tan": sp.tan,
        "exp": sp.exp, "ln": sp.log, "log": sp.log, "sqrt": sp.sqrt,
        "e": sp.E, "pi": sp.pi
    })
    f = sp.lambdify(x, expr, 'math')
    return expr, f


def trapecio(funcion_str, a, b, n):
    """
    Regla del Trapecio compuesta.
    f(x): string de la función
    a, b: límites de integración
    n: número de subintervalos
    """
    expr, f = _parse_funcion(funcion_str)
    h = (b - a) / n

    xs = [a + i * h for i in range(n + 1)]
    ys = [f(xi) for xi in xs]

    suma_extremos = ys[0] + ys[-1]
    suma_internos = sum(ys[1:-1])
    integral = (h / 2) * (suma_extremos + 2 * suma_internos)

    tabla = [{"i": i, "xi": xs[i], "fi": ys[i]} for i in range(n + 1)]

    curva = _muestrear_funcion(f, a, b)

    return {
        "tabla": tabla,
        "h": h,
        "integral": integral,
        "curva": curva,
        "a": a,
        "b": b,
        "n": n
    }


def simpson(funcion_str, a, b, n):
    """
    Regla de Simpson 1/3 compuesta. n debe ser par.
    """
    if n % 2 != 0:
        raise ValueError("n debe ser un número par para la Regla de Simpson.")

    expr, f = _parse_funcion(funcion_str)
    h = (b - a) / n

    xs = [a + i * h for i in range(n + 1)]
    ys = [f(xi) for xi in xs]

    suma_impares = sum(ys[i] for i in range(1, n, 2))
    suma_pares = sum(ys[i] for i in range(2, n, 2))
    integral = (h / 3) * (ys[0] + ys[-1] + 4 * suma_impares + 2 * suma_pares)

    tabla = [{"i": i, "xi": xs[i], "fi": ys[i]} for i in range(n + 1)]

    curva = _muestrear_funcion(f, a, b)

    return {
        "tabla": tabla,
        "h": h,
        "integral": integral,
        "curva": curva,
        "a": a,
        "b": b,
        "n": n
    }


def area_region(funcion_str, a, b, n=200, funcion2_str=None):
    """
    Área de una región plana.
    Caso I: solo f(x) -> área entre f(x), el eje X y las verticales x=a, x=b (usa |f(x)|).
    Caso II: f(x) y g(x) -> área entre las dos curvas (usa |f(x)-g(x)|).
    Se aproxima con Simpson compuesto (n par, por defecto 200).
    """
    if n % 2 != 0:
        n += 1

    expr1, f = _parse_funcion(funcion_str)

    if funcion2_str:
        expr2, g = _parse_funcion(funcion2_str)
        h_fn = lambda xi: abs(f(xi) - g(xi))
        caso = "II"
    else:
        h_fn = lambda xi: abs(f(xi))
        caso = "I"

    h = (b - a) / n
    xs = [a + i * h for i in range(n + 1)]
    ys = [h_fn(xi) for xi in xs]

    suma_impares = sum(ys[i] for i in range(1, n, 2))
    suma_pares = sum(ys[i] for i in range(2, n, 2))
    area = (h / 3) * (ys[0] + ys[-1] + 4 * suma_impares + 2 * suma_pares)

    curva_f = _muestrear_funcion(f, a, b)
    curva_g = _muestrear_funcion(g, a, b) if funcion2_str else None

    return {
        "area": area,
        "caso": caso,
        "curva_f": curva_f,
        "curva_g": curva_g,
        "a": a,
        "b": b
    }


def _muestrear_funcion(f, a, b, n_muestras=80):
    """Genera puntos (x,y) de una función evaluable para graficar."""
    paso = (b - a) / (n_muestras - 1)
    curva = []
    for i in range(n_muestras):
        xi = a + i * paso
        try:
            yi = f(xi)
        except Exception:
            yi = None
        curva.append({"x": xi, "y": yi})
    return curva
