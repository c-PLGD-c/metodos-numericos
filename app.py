from flask import Flask, render_template, request, jsonify
from modules.raices import newton_raphson, newton_modificado
from modules.sistemas_lineales import jacobi, gauss_seidel
from modules.interpolacion import lagrange, diferencias_divididas, neville_aitken
from modules.integracion import trapecio, simpson, area_region
from modules.kepler import resolver_kepler, posicion_orbital, comparar_tle, trayectoria_tle
import secrets
import os
from dotenv import load_dotenv
from flask import redirect, make_response

load_dotenv()

app = Flask(__name__)
# ─── LOGIN CONFIG ───────────────────────────────────────────────
USERS = {
    os.getenv("USER_ADMIN"): os.getenv("PASS_ADMIN"),
    os.getenv("USER_LAB"): os.getenv("PASS_LAB")
}
sessions = {}

def generar_token():
    return secrets.token_hex(32)

def token_valido():
    token = request.cookies.get("token")
    return token if token in sessions else None

RUTAS_PUBLICAS = {"/login", "/auth/login", "/auth/check"}

@app.before_request
def requerir_login():
    if request.path.startswith("/static"):
        return
    if request.path in RUTAS_PUBLICAS or request.path.startswith("/auth/"):
        return
    if not token_valido():
        if request.path.startswith("/api/"):
            return jsonify({"error": "No autorizado"}), 401
        return redirect("/login")


@app.route("/login")
def vista_login():
    return render_template("login.html")


@app.route("/auth/login", methods=["POST"])
def auth_login():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")
    if USERS.get(username) == password:
        token = generar_token()
        sessions[token] = {"username": username}
        resp = make_response(jsonify({"ok": True}))
        resp.set_cookie("token", token, httponly=True, max_age=86400, path="/")
        return resp
    return jsonify({"ok": False, "error": "Usuario o contraseña incorrectos"}), 401


@app.route("/auth/logout", methods=["POST"])
def auth_logout():
    token = request.cookies.get("token")
    if token in sessions:
        del sessions[token]
    resp = make_response(jsonify({"success": True}))
    resp.set_cookie("token", "", max_age=0, path="/")
    return resp


@app.route("/auth/check")
def auth_check():
    token = token_valido()
    if token:
        return jsonify({"authenticated": True, "username": sessions[token]["username"]})
    return jsonify({"authenticated": False})


@app.route("/auth/me")
def auth_me():
    token = token_valido()
    if token:
        return jsonify({"username": sessions[token]["username"]})
    return jsonify({"username": None})

@app.route("/")
def home():
    return render_template("index.html")


@app.route("/raices/newton-raphson")
def vista_newton_raphson():
    return render_template("newton_raphson.html")

@app.route("/raices/newton-modificado")
def vista_newton_modificado():
    return render_template("newton_modificado.html")

@app.route("/sel/jacobi")
def vista_jacobi():
    return render_template("jacobi.html")


@app.route("/sel/gauss-seidel")
def vista_gauss_seidel():
    return render_template("gauss_seidel.html")

@app.route("/sel/comparar")
def vista_comparar_sel():
    return render_template("comparar_sel.html")

@app.route("/interpolacion/lagrange")
def vista_lagrange():
    return render_template("lagrange.html")


@app.route("/interpolacion/dif-divididas")
def vista_dif_divididas():
    return render_template("dif_divididas.html")


@app.route("/interpolacion/neville-aitken")
def vista_neville():
    return render_template("neville.html")

@app.route("/integracion/trapecio")
def vista_trapecio():
    return render_template("trapecio.html")


@app.route("/integracion/simpson")
def vista_simpson():
    return render_template("simpson.html")


@app.route("/integracion/areas")
def vista_areas():
    return render_template("areas.html")

@app.route("/aplicaciones/kepler")
def vista_kepler():
    return render_template("kepler.html")

@app.route("/api/newton-raphson", methods=["POST"])
def api_newton_raphson():
    data = request.get_json()
    try:
        resultado = newton_raphson(
            expr_str=data["funcion"],
            x0=float(data["x0"]),
            tol=float(data.get("tolerancia", 0.001)),
            max_iter=int(data.get("max_iter", 50))
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@app.route("/api/newton-modificado", methods=["POST"])
def api_newton_modificado():
    data = request.get_json()
    try:
        resultado = newton_modificado(
            expr_str=data["funcion"],
            x0=float(data["x0"]),
            tol=float(data.get("tolerancia", 0.001)),
            max_iter=int(data.get("max_iter", 50))
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

@app.route("/api/jacobi", methods=["POST"])
def api_jacobi():
    data = request.get_json()
    try:
        resultado = jacobi(
            A=data["A"],
            b=data["b"],
            x0=data["x0"],
            tol=float(data.get("tolerancia", 0.001)),
            max_iter=int(data.get("max_iter", 100)),
            criterio=data.get("criterio", "absoluto")
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@app.route("/api/gauss-seidel", methods=["POST"])
def api_gauss_seidel():
    data = request.get_json()
    try:
        resultado = gauss_seidel(
            A=data["A"],
            b=data["b"],
            x0=data["x0"],
            tol=float(data.get("tolerancia", 0.001)),
            max_iter=int(data.get("max_iter", 100)),
            criterio=data.get("criterio", "absoluto")
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

@app.route("/api/lagrange", methods=["POST"])
def api_lagrange():
    data = request.get_json()
    try:
        x_eval = data.get("x_eval")
        x_eval = float(x_eval) if x_eval not in (None, "") else None
        resultado = lagrange(puntos=data["puntos"], x_eval=x_eval)
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@app.route("/api/dif-divididas", methods=["POST"])
def api_dif_divididas():
    data = request.get_json()
    try:
        x_eval = data.get("x_eval")
        x_eval = float(x_eval) if x_eval not in (None, "") else None
        resultado = diferencias_divididas(puntos=data["puntos"], x_eval=x_eval)
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@app.route("/api/neville", methods=["POST"])
def api_neville():
    data = request.get_json()
    try:
        resultado = neville_aitken(puntos=data["puntos"], x_eval=float(data["x_eval"]))
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

@app.route("/api/trapecio", methods=["POST"])
def api_trapecio():
    data = request.get_json()
    try:
        resultado = trapecio(
            funcion_str=data["funcion"],
            a=float(data["a"]),
            b=float(data["b"]),
            n=int(data["n"])
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@app.route("/api/simpson", methods=["POST"])
def api_simpson():
    data = request.get_json()
    try:
        resultado = simpson(
            funcion_str=data["funcion"],
            a=float(data["a"]),
            b=float(data["b"]),
            n=int(data["n"])
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@app.route("/api/areas", methods=["POST"])
def api_areas():
    data = request.get_json()
    try:
        funcion2 = data.get("funcion2") or None
        resultado = area_region(
            funcion_str=data["funcion"],
            a=float(data["a"]),
            b=float(data["b"]),
            funcion2_str=funcion2
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

@app.route("/api/comparar-sel", methods=["POST"])
def api_comparar_sel():
    data = request.get_json()
    try:
        A = data["A"]
        b = data["b"]
        x0 = data["x0"]
        tol = float(data.get("tolerancia", 0.001))
        max_iter = int(data.get("max_iter", 100))
        criterio = data.get("criterio", "absoluto")

        r_jacobi = jacobi(A, b, x0, tol=tol, max_iter=max_iter, criterio=criterio)
        r_gs = gauss_seidel(A, b, x0, tol=tol, max_iter=max_iter, criterio=criterio)

        return jsonify({"ok": True, "jacobi": r_jacobi, "gauss_seidel": r_gs})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

@app.route("/api/kepler/resolver", methods=["POST"])
def api_kepler_resolver():
    data = request.get_json()
    try:
        resultado = resolver_kepler(
            M_deg=float(data["M_deg"]),
            e=float(data["e"]),
            tol=float(data.get("tolerancia", 1e-10)),
            max_iter=int(data.get("max_iter", 50))
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

@app.route("/api/kepler/posicion", methods=["POST"])
def api_kepler_posicion():
    data = request.get_json()
    try:
        resultado = posicion_orbital(
            a_km=float(data["a_km"]),
            e=float(data["e"]),
            i_deg=float(data["i_deg"]),
            raan_deg=float(data["raan_deg"]),
            argp_deg=float(data["argp_deg"]),
            M_deg=float(data["M_deg"]),
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

@app.route("/api/kepler/comparar-tle", methods=["POST"])
def api_kepler_comparar_tle():
    data = request.get_json()
    try:
        resultado = comparar_tle(data["line1"], data["line2"])
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

@app.route("/api/kepler/trayectoria", methods=["POST"])
def api_kepler_trayectoria():
    data = request.get_json()
    try:
        resultado = trayectoria_tle(
            data["line1"], data["line2"],
            n_puntos=int(data.get("n_puntos", 120))
        )
        return jsonify({"ok": True, "resultado": resultado})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
