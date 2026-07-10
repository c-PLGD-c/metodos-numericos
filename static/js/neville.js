async function calcularNeville() {
  const puntos = leerPuntos();
  const xEvalRaw = document.getElementById("x_eval").value;

  const errorBox = document.getElementById("error");
  const resultado = document.getElementById("resultado");
  errorBox.style.display = "none";

  if (xEvalRaw === "") {
    errorBox.textContent = "Debes ingresar un valor de x para evaluar.";
    errorBox.style.display = "block";
    resultado.style.display = "none";
    return;
  }
  const x_eval = parseFloat(xEvalRaw);

  try {
    const resp = await fetch("/api/neville", {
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

    // Encabezado dinámico: xi, Q[i][0], Q[i][1], ...
    const thead = document.getElementById("thead-neville");
    let headHtml = "<th>xi</th><th>Orden 0</th>";
    for (let k = 1; k < n; k++) headHtml += `<th>Orden ${k}</th>`;
    thead.innerHTML = headHtml;

    // Filas
    const tbody = document.querySelector("#tabla-neville tbody");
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

    // Resultado
    document.getElementById("estimacion-out").textContent =
      `P(${r.x_eval}) ≈ ${fmtI(r.estimacion)}`;

    // Gráfica
    dibujarGrafica(r.curva, r.puntos, r.x_eval, r.estimacion);

    resultado.style.display = "block";
  } catch (e) {
    errorBox.textContent = "Error de conexión: " + e.message;
    errorBox.style.display = "block";
  }
}
