let chartInstancia = null;

function fmtI(n) {
  if (typeof n !== "number") return n;
  return n.toFixed(6);
}

function dibujarGraficaIntegral(curva, a, b) {
  const canvas = document.getElementById("grafica");
  if (chartInstancia) chartInstancia.destroy();

  const puntosArea = curva.filter(p => p.y !== null).map(p => ({ x: p.x, y: p.y }));

  chartInstancia = new Chart(canvas, {
    type: "line",
    data: {
      datasets: [
        {
          label: "f(x)",
          data: puntosArea,
          borderColor: "#00D9C0",
          backgroundColor: "rgba(0,217,192,0.15)",
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          tension: 0.15
        }
      ]
    },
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
