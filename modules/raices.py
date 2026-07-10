"""
Módulo: Raíces de Ecuaciones
Métodos: Newton-Raphson y Newton Modificado
Basado en la notación del curso Métodos Numéricos - UNTELS
"""
import sympy as sp

x = sp.symbols('x')


def _preparar_funcion(expr_str):
    """Convierte un string tipo '3*x + sen(x) - exp(x)' en función evaluable."""
    expr = sp.sympify(expr_str, locals={
        "sen": sp.sin, "sin": sp.sin, "cos": sp.cos, "tan": sp.tan,
        "exp": sp.exp, "ln": sp.log, "log": sp.log, "sqrt": sp.sqrt,
        "e": sp.E, "pi": sp.pi
    })
    f = sp.lambdify(x, expr, 'math')
    fp = sp.lambdify(x, sp.diff(expr, x), 'math')
    return expr, f, fp


def newton_raphson(expr_str, x0, tol=0.001, max_iter=50):
    """
    Método de Newton-Raphson:
    x_{n+1} = x_n - f(x_n)/f'(x_n)
    Devuelve lista de iteraciones y la raíz aproximada.
    """
    expr, f, fp = _preparar_funcion(expr_str)
    iteraciones = []
    xn = x0

    for n in range(max_iter):
        fxn = f(xn)
        fpxn = fp(xn)
        if fpxn == 0:
            raise ValueError(f"f'(x_{n}) = 0. El método no puede continuar.")

        x_next = xn - fxn / fpxn
        error = abs(x_next - xn)

        iteraciones.append({
            "n": n,
            "xn": xn,
            "fxn": fxn,
            "fpxn": fpxn,
            "x_next": x_next,
            "error": error
        })

        if error <= tol:
            return {
                "expr": str(expr),
                "iteraciones": iteraciones,
                "raiz": x_next,
                "convergio": True
            }
        xn = x_next

    return {
        "expr": str(expr),
        "iteraciones": iteraciones,
        "raiz": xn,
        "convergio": False
    }


def newton_modificado(expr_str, x0, tol=0.001, max_iter=50):
    """
    Método de Newton Modificado:
    x_{n+1} = x_n - f(x_n)/f'(x_0)   (la derivada SIEMPRE se evalúa en x0)
    """
    expr, f, fp = _preparar_funcion(expr_str)
    fp_x0 = fp(x0)
    if fp_x0 == 0:
        raise ValueError("f'(x0) = 0. El método no puede iniciar.")

    iteraciones = []
    xn = x0

    for n in range(max_iter):
        fxn = f(xn)
        x_next = xn - fxn / fp_x0
        error = abs(x_next - xn)

        iteraciones.append({
            "n": n,
            "xn": xn,
            "fxn": fxn,
            "fp_x0": fp_x0,
            "x_next": x_next,
            "error": error
        })

        if error <= tol:
            return {
                "expr": str(expr),
                "iteraciones": iteraciones,
                "raiz": x_next,
                "convergio": True
            }
        xn = x_next

    return {
        "expr": str(expr),
        "iteraciones": iteraciones,
        "raiz": xn,
        "convergio": False
    }
