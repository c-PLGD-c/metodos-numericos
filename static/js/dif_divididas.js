async function calcularDifDivididas() {
  const puntos = leerPuntos();
  const xEvalRaw = document.getElementById("x_eval").value;
  const x_eval = xEvalRaw === "" ? null : parseFloat(xEvalRaw);

  const errorBox = document.getElementById("error");
  const resultado = document.getElementById("resultado");
  errorBox.style.display = "none";

  try {
    const resp = await fetch("/api/dif-divididas", {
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
    const n = r.tabla.length;

    // Encabezado dinámico: xi, f[xi], f[xi,xi+1], ...
    const thead = document.getElementById("thead-dif");
    let headHtml = "<th>xi</th><th>f[xi]</th>";
    for (let k = 1; k < n; k++) headHtml += `<th>Orden ${k}</th>`;
    thead.innerHTML = headHtml;

    // Filas: xi + valores de la fila i de la tabla triangular
    const tbody = document.querySelector("#tabla-dif tbody");
    tbody.innerHTML = "";
    r.puntos.forEach((p, i) => {
      const fila = document.createElement("tr");
      let filaHtml = `<td>${fmtI(p[0])}</td>`;
      r.tabla[i].forEach(val => {
        filaHtml += `<td>${fmtI(val)}</td>`;
      });
      fila.innerHTML = filaHtml;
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
