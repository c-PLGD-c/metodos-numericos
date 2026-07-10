let chartInstancia = null;

function generarPuntos() {
  const n = parseInt(document.getElementById("npuntos").value);
  const grid = document.getElementById("puntos-grid");
  let html = '<div class="readout-wrap"><table class="readout" style="text-align:center">';
  html += "<thead><tr><th>#</th><th>x</th><th>f(x)</th></tr></thead><tbody>";
  for (let i = 0; i < n; i++) {
    html += `<tr>
      <td>${i}</td>
      <td><input type="number" step="any" class="pt-x" data-i="${i}" value="${i}" style="width:90px"></td>
      <td><input type="number" step="any" class="pt-y" data-i="${i}" value="0" style="width:90px"></td>
    </tr>`;
  }
  html += "</tbody></table></div>";
  grid.innerHTML = html;
}

function leerPuntos() {
  const n = parseInt(document.getElementById("npuntos").value);
  const xs = Array(n).fill(0);
  const ys = Array(n).fill(0);
  document.querySelectorAll(".pt-x").forEach(inp => { xs[parseInt(inp.dataset.i)] = parseFloat(inp.value); });
  document.querySelectorAll(".pt-y").forEach(inp => { ys[parseInt(inp.dataset.i)] = parseFloat(inp.value); });
  const puntos = [];
  for (let i = 0; i < n; i++) puntos.push([xs[i], ys[i]]);
  return puntos;
}

function fmtI(n) {
  if (typeof n !== "number") return n;
  return n.toFixed(4);
}

function dibujarGrafica(curva, puntos, xEval, yEval) {
  const canvas = document.getElementById("grafica");
  if (chartInstancia) chartInstancia.destroy();

  const datasets = [
    {
      label: "Polinomio interpolador",
      data: curva.filter(p => p.y !== null).map(p => ({ x: p.x, y: p.y })),
      borderColor: "#00D9C0",
      backgroundColor: "transparent",
      borderWidth: 2,
      pointRadius: 0,
      tension: 0
    },
    {
      label: "Puntos dados",
      data: puntos.map(p => ({ x: p[0], y: p[1] })),
      borderColor: "#FFB000",
      backgroundColor: "#FFB000",
      pointRadius: 5,
      showLine: false,
      type: "scatter"
    }
  ];

  if (xEval !== undefined && yEval !== undefined && !isNaN(xEval) && !isNaN(yEval)) {
    datasets.push({
      label: "Estimación",
      data: [{ x: xEval, y: yEval }],
      borderColor: "#FF5C5C",
      backgroundColor: "#FF5C5C",
      pointRadius: 7,
      pointStyle: "star",
      showLine: false,
      type: "scatter"
    });
  }

  chartInstancia = new Chart(canvas, {
    type: "line",
    data: { datasets },
    options: {
      responsive: true,
      scales: {
        x: { type: "linear", grid: { color: "#2A3140" }, ticks: { color: "#8B93A3" } },
        y: { grid: { color: "#2A3140" }, ticks: { color: "#8B93A3" } }
      },
      plugins: {
        legend: { labels: { color: "#E8EAED", font: { family: "IBM Plex Mono" } } }
      }
    }
  });
}
