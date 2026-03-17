/* =========================================
   GLOBAL VARIABLES
========================================= */

let chartA = null;
let chartB = null;

const uploadBox = document.getElementById("upload-box");
const fileInput = document.getElementById("file-input");


/* =========================================
   DRAG & DROP / CLICK UPLOAD
========================================= */

uploadBox.addEventListener("click", () => fileInput.click());

uploadBox.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadBox.style.borderColor = "#4f9cff";
});

uploadBox.addEventListener("dragleave", () => {
    uploadBox.style.borderColor = "rgba(255,255,255,0.3)";
});

uploadBox.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadBox.style.borderColor = "rgba(255,255,255,0.3)";
    const file = e.dataTransfer.files[0];
    handleFile(file);
});

fileInput.addEventListener("change", (e) => {
    handleFile(e.target.files[0]);
});


/* =========================================
   HANDLE FILE
========================================= */

function handleFile(file) {
    if (!file) return;

    // Show image preview
    const preview = document.getElementById("preview-img");
    const reader = new FileReader();

    reader.onload = function(e) {
        preview.src = e.target.result;
        preview.style.display = "block";
    };

    reader.readAsDataURL(file);

    // Send to backend
    const formData = new FormData();
    formData.append("file", file);

    fetch("/predict", {
        method: "POST",
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        updateModel("a", data.model_a);
        updateModel("b", data.model_b);
        updateWinner(data.model_a, data.model_b);
    })
    .catch(err => console.error(err));
}

/* =========================================
   UPDATE MODEL CARD
========================================= */

function updateModel(id, model) {

    const predictionElement = document.getElementById(`prediction-${id}`);
    const confidenceElement = document.getElementById(`confidence-${id}`);

    predictionElement.innerText = model.prediction;

    animateCounter(confidenceElement, model.confidence * 100);

    createBarChart(id, model.probabilities);
}


/* =========================================
   ANIMATED COUNT-UP
========================================= */

function animateCounter(element, target) {

    let start = 0;
    const duration = 1000;
    const increment = target / (duration / 16);

    function update() {
        start += increment;
        if (start < target) {
            element.innerText = start.toFixed(1) + "%";
            requestAnimationFrame(update);
        } else {
            element.innerText = target.toFixed(2) + "%";
        }
    }

    update();
}


/* =========================================
   BAR CHART
   - Gradient per disease
   - Glow on highest bar
   - Smooth animation
   - No overlapping
========================================= */

function createBarChart(id, probs) {

    const ctx = document.getElementById(`chart-${id}`).getContext("2d");

    if (id === "a" && chartA) chartA.destroy();
    if (id === "b" && chartB) chartB.destroy();

    const labels = Object.keys(probs);
    const values = Object.values(probs);

    const gradients = labels.map(label => {

        const gradient = ctx.createLinearGradient(0, 0, 0, 350);
        const l = label.toLowerCase();

        if (l.includes("normal")) {
            gradient.addColorStop(0, "#4ade80");
            gradient.addColorStop(1, "#16a34a");
        }
        else if (l.includes("corona")) {
            gradient.addColorStop(0, "#fb923c");
            gradient.addColorStop(1, "#ea580c");
        }
        else if (l.includes("pneumonia")) {
            gradient.addColorStop(0, "#60a5fa");
            gradient.addColorStop(1, "#1e40af");
        }
        else if (l.includes("tuberculosis")) {
            gradient.addColorStop(0, "#c084fc");
            gradient.addColorStop(1, "#7e22ce");
        }

        return gradient;
    });

    const chart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: gradients,
                borderRadius: 10,
                borderSkipped: false,
                barPercentage: 0.6,
                categoryPercentage: 0.6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1200,
                easing: "easeOutQuart"
            },
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false }
            },
            layout: {
                padding: {
                    top: 20,
                    bottom: 20
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: "#ffffff",
                        maxRotation: 0,
                        minRotation: 0,
                        autoSkip: false,
                        font: { size: 11 }
                    },
                    grid: { display: false }
                },
                y: {
                    beginAtZero: true,
                    max: 1,
                    ticks: {
                        color: "#ffffff",
                        callback: value => (value * 100) + "%"
                    }
                }
            }
        },
        plugins: [{
            afterDatasetsDraw(chart) {

                const { ctx } = chart;
                const dataset = chart.data.datasets[0].data;
                const maxValue = Math.max(...dataset);

                ctx.save();

                chart.getDatasetMeta(0).data.forEach((bar, index) => {

                    const value = dataset[index];
                    const percentage = (value * 100).toFixed(1) + "%";

                    if (value === maxValue) {
                        ctx.shadowColor = "#ffffff";
                        ctx.shadowBlur = 18;
                    } else {
                        ctx.shadowBlur = 0;
                    }

                    ctx.font = "bold 14px Arial";
                    ctx.fillStyle = "#ffffff";
                    ctx.textAlign = "center";

                    ctx.fillText(percentage, bar.x, bar.y - 8);
                });

                ctx.restore();
            }
        }]
    });

    if (id === "a") chartA = chart;
    else chartB = chart;
}


/* =========================================
   WINNER LOGIC
========================================= */

function updateWinner(modelA, modelB) {

    const winnerBox = document.getElementById("winner-box");
    const winnerName = document.getElementById("winner-name");
    const diffElement = document.getElementById("confidence-diff");

    const cardA = document.getElementById("card-a");
    const cardB = document.getElementById("card-b");

    const diff = Math.abs(modelA.confidence - modelB.confidence);
    const diffPercent = (diff * 100).toFixed(2) + "%";

    cardA.classList.remove("winner");
    cardB.classList.remove("winner");

    if (modelA.confidence > modelB.confidence) {
        winnerName.innerText = "Sequential Model";
        cardA.classList.add("winner");
    } else {
        winnerName.innerText = "Functional Model";
        cardB.classList.add("winner");
    }

    diffElement.innerText = diffPercent;
    winnerBox.style.display = "block";
}