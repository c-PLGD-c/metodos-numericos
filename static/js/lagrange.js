async function calcularLagrange() {
  const puntos = leerPuntos();
  const xEvalRaw = document.getElementById("x_eval").value;
  const x_eval = xEvalRaw === "" ? null : parseFloat(xEvalRaw);

  const errorBox = document.getElementById("error");
  const resultado = document.getElementById("resultado");
  errorBox.style.display = "none";

  try {
    const resp = await fetch("/api/lagrange", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ puntos, x_eval })
    });
    const data = await resp.json();

    if (!data.ok) {
      errorBox.textContent = data.error;
      errorBox.style.display = "block";
      resultado.style.display = "none";
      return;
    }

    const r = data.resultado;

    // Tabla de términos L_i(x)
    const tbody = document.querySelector("#tabla-terminos tbody");
    tbody.innerHTML = "";
    r.terminos.forEach(t => {
      const fila = document.createElement("tr");
      fila.innerHTML = `<td>${t.i}</td><td>${fmtI(t.xi)}</td><td>${fmtI(t.fi)}</td><td>${t.Li}</td>`;
      tbody.appendChild(fila);
    });

    // Polinomio
    document.getElementById("polinomio-out").textContent = "P(x) = " + r.polinomio;

    // Evaluación
    const evalWrap = document.getElementById("evaluacion-wrap");
    if (r.evaluacion !== undefined) {
      document.getElementById("evaluacion-out").textContent =
        `P(${r.x_eval}) = ${fmtI(r.evaluacion)}`;
      evalWrap.style.display = "block";
    } else {
      evalWrap.style.display = "none";
    }

    // Gráfica
    dibujarGrafica(r.curva, r.puntos, r.x_eval, r.evaluacion);

    resultado.style.display = "block";
  } catch (e) {
    errorBox.textContent = "Error de conexión: " + e.message;
    errorBox.style.display = "block";
  }
}
