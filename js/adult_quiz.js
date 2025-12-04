(function () {
  const QUIZ_DATA = [
    { text: "Cuando veo un mapa mental o un diagrama, entiendo más rápido el concepto.", category: "Visual", image: "https://placehold.co/900x400/C7D2FE/1F2937?text=Mapa+mental" },
    { text: "Prefiero escuchar podcasts, clases grabadas o debates en vivo para aprender.", category: "Auditivo", image: "https://placehold.co/900x400/FBCFE8/1F2937?text=Podcast+educativo" },
    { text: "Aprendo mejor prototipando, moviéndome o experimentando con objetos reales.", category: "Kinestésico", image: "https://placehold.co/900x400/A7F3D0/1F2937?text=Prototipo+en+mesa" },
    { text: "Necesito comprender la lógica y tener listas de pasos para avanzar con confianza.", category: "Lógico", image: "https://placehold.co/900x400/FDE68A/1F2937?text=Lista+de+procesos" },
    { text: "Uso dashboards o visualizaciones para tomar decisiones rápidas.", category: "Visual", image: "https://placehold.co/900x400/C7D2FE/1F2937?text=Dashboard+colorido" },
    { text: "Grabo notas de voz o converso con colegas para clarificar mis ideas.", category: "Auditivo", image: "https://placehold.co/900x400/FBCFE8/1F2937?text=Reunion+virtual" },
    { text: "Me cuesta concentrarme si no estoy involucrado físicamente en la actividad.", category: "Kinestésico", image: "https://placehold.co/900x400/A7F3D0/1F2937?text=Taller+colaborativo" },
    { text: "Las hojas de cálculo, los KPIs y los frameworks me ayudan a priorizar.", category: "Lógico", image: "https://placehold.co/900x400/FDE68A/1F2937?text=KPIs+y+datos" },
    { text: "Organizo presentaciones con recursos visuales para transmitir mis ideas.", category: "Visual", image: "https://placehold.co/900x400/C7D2FE/1F2937?text=Presentacion+visual" },
    { text: "Prefiero sesiones de preguntas y respuestas a lecturas extensas.", category: "Auditivo", image: "https://placehold.co/900x400/FBCFE8/1F2937?text=Sesion+Q+A" }
  ];

  const RECOMMENDATIONS = {
    Visual: {
      headline: "Estilo Visual",
      copy: "Tu talento está en sintetizar información con recursos visuales. Potencia tu aprendizaje con tableros, esquemas y prototipos de alta fidelidad.",
      careers: ["Diseño de experiencia", "Arquitectura", "Marketing digital", "Dirección de arte"]
    },
    Auditivo: {
      headline: "Estilo Auditivo",
      copy: "Aprendes a través de la conversación y el sonido. Prioriza mentorías, masterminds y recursos de audio para mantenerte actualizado.",
      careers: ["Docencia", "Mentoría", "Comunicación corporativa", "Coaching ejecutivo"]
    },
    "Kinestésico": {
      headline: "Estilo Kinestésico",
      copy: "Necesitas poner manos a la obra para consolidar conocimientos. Incorpora simulaciones, laboratorios y experiencias inmersivas en tu agenda.",
      careers: ["Innovación de servicios", "Logística", "Operaciones", "Diseño de experiencias"]
    },
    "Lógico": {
      headline: "Estilo Lógico",
      copy: "Tu mente busca patrones y frameworks. Apóyate en analítica, casos cuantitativos y experimentos controlados para avanzar.",
      careers: ["Consultoría", "Análisis de datos", "Planeación estratégica", "Gestión de producto"]
    }
  };

  const INITIAL_SCORES = { Visual: 0, Auditivo: 0, "Kinestésico": 0, "Lógico": 0 };

  const TEST_ID = "learning_style_v1";
  const TEST_TITLE = "Test de estilo de aprendizaje";

  document.addEventListener("DOMContentLoaded", () => {
    const container = document.querySelector("[data-learning-quiz]");
    if (!container || typeof Chart === "undefined") {
      return;
    }

    const steps = {
      welcome: container.querySelector('[data-learning-step="welcome"]'),
      quiz: container.querySelector('[data-learning-step="quiz"]'),
      results: container.querySelector('[data-learning-step="results"]')
    };

    const startButton = container.querySelector("[data-learning-start]");
    const identifyButton = container.querySelector("[data-learning-identify]");
    const skipButton = container.querySelector("[data-learning-skip]");
    const repeatButton = container.querySelector("[data-learning-repeat]");
    const saveButton = container.querySelector("[data-learning-save]");

    const progressNode = container.querySelector("[data-learning-progress]");
    const progressLabel = container.querySelector("[data-learning-progress-label]");
    const indexNode = container.querySelector("[data-learning-index]");
    const totalNode = container.querySelector("[data-learning-total]");
    const questionNode = container.querySelector("[data-learning-question]");
    const imageNode = container.querySelector("[data-learning-image]");
    const chartCanvas = container.querySelector("[data-learning-chart]");
    const mainNode = container.querySelector("[data-learning-main]");
    const recommendationNode = container.querySelector("[data-learning-recommendation]");
    const feedbackNode = container.querySelector("[data-learning-feedback]");
    const pauseButton = container.querySelector("[data-learning-pause]");
    const progressFeedbackNode = container.querySelector("[data-learning-progress-feedback]");
    const resumeWrapper = container.querySelector("[data-learning-resume]");
    const resumeText = container.querySelector("[data-learning-resume-text]");
    const resumeAction = container.querySelector("[data-learning-resume-action]");
    const resumeClear = container.querySelector("[data-learning-resume-clear]");

    if (totalNode) {
      totalNode.textContent = String(QUIZ_DATA.length);
    }

    const storage = window.KlesisStorage;
    const activeUser = storage?.loadActiveUser?.();

    let currentIndex = 0;
    let scores = { ...INITIAL_SCORES };
    let chartInstance = null;
    let latestResults = null;
    let storedEntry = null;

    function showStep(key) {
      Object.values(steps).forEach((step) => {
        if (step) {
          step.classList.add("hidden");
        }
      });
      const target = steps[key];
      if (target) {
        target.classList.remove("hidden");
      }
    }

    function renderQuestion() {
      if (currentIndex >= QUIZ_DATA.length) {
        showResults();
        return;
      }

      const item = QUIZ_DATA[currentIndex];
      if (indexNode) {
        indexNode.textContent = String(currentIndex + 1);
      }
      if (questionNode) {
        questionNode.textContent = item.text;
      }
      if (imageNode) {
        imageNode.src = item.image;
        imageNode.onerror = () => {
          imageNode.src = "https://placehold.co/900x400/E2E8F0/1F2937?text=Imagen+no+disponible";
        };
      }
      updateProgress(currentIndex / QUIZ_DATA.length);
      enableActions();
    }

    function handleAnswer(identified) {
      disableActions();
      if (identified) {
        const category = QUIZ_DATA[currentIndex].category;
        if (Object.prototype.hasOwnProperty.call(scores, category)) {
          scores[category] += 1;
        }
      }
      currentIndex += 1;
      window.setTimeout(renderQuestion, 140);
    }

    function showResults() {
      showStep("results");
      if (storedEntry && storage && activeUser?.id) {
        storage.removeTestProgress(activeUser.id, TEST_ID);
        storedEntry = null;
        hydrateSavedProgress();
      }
      updateProgress(1);
      latestResults = null;
      setFeedback("");
      setPauseFeedback("");

      const mainStyle = resolveDominantStyle(scores);
      const recommendation = RECOMMENDATIONS[mainStyle] || null;

      if (mainNode) {
        mainNode.textContent = recommendation ? recommendation.headline : "Perfil equilibrado";
      }

      if (recommendationNode) {
        recommendationNode.textContent = recommendation
          ? recommendation.copy
          : "Tus resultados están balanceados entre los estilos. Explora múltiples formatos de aprendizaje.";
      }

      const labels = Object.keys(scores);
      const values = labels.map((key) => scores[key]);

      if (chartInstance) {
        chartInstance.destroy();
      }

      if (chartCanvas) {
        chartInstance = new Chart(chartCanvas.getContext("2d"), {
          type: "bar",
          data: {
            labels,
            datasets: [
              {
                label: "Nivel de identificación",
                data: values,
                backgroundColor: [
                  "rgba(37, 99, 235, 0.65)",
                  "rgba(236, 72, 153, 0.65)",
                  "rgba(16, 185, 129, 0.65)",
                  "rgba(250, 204, 21, 0.75)"
                ],
                borderRadius: 8,
                borderSkipped: false
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: {
                ticks: { font: { weight: "600" } },
                grid: { display: false }
              },
              y: {
                beginAtZero: true,
                grid: { color: "rgba(148, 163, 184, 0.25)" },
                ticks: { stepSize: 1 }
              }
            }
          }
        });
      }

      latestResults = {
        quizId: TEST_ID,
        completedAt: new Date().toISOString(),
        mainPower: mainStyle,
        scores: { ...scores },
        metadata: { type: "learning_style" }
      };
    }

    function updateProgress(fraction) {
      const safe = Math.max(0, Math.min(fraction, 1));
      if (progressNode) {
        progressNode.style.width = `${safe * 100}%`;
      }
      if (progressLabel) {
        progressLabel.textContent = `${Math.round(safe * 100)}% completado`;
      }
    }

    function resetQuiz() {
      currentIndex = 0;
      scores = { ...INITIAL_SCORES };
      latestResults = null;
      showStep("welcome");
      updateProgress(0);
      setFeedback("");
      setPauseFeedback("");
      hydrateSavedProgress();
    }

    function resolveDominantStyle(map) {
      let bestKey = Object.keys(map)[0];
      let bestValue = -Infinity;
      Object.entries(map).forEach(([key, value]) => {
        if (value > bestValue) {
          bestValue = value;
          bestKey = key;
        }
      });
      return bestKey;
    }

    function setFeedback(message, state) {
      if (!feedbackNode) {
        return;
      }
      feedbackNode.textContent = message;
      if (!message) {
        feedbackNode.removeAttribute("data-state");
        return;
      }
      if (state) {
        feedbackNode.setAttribute("data-state", state);
      } else {
        feedbackNode.removeAttribute("data-state");
      }
    }

    function enableActions() {
      identifyButton?.removeAttribute("disabled");
      skipButton?.removeAttribute("disabled");
    }

    function disableActions() {
      identifyButton?.setAttribute("disabled", "true");
      skipButton?.setAttribute("disabled", "true");
    }

    function setPauseFeedback(message, tone) {
      if (!progressFeedbackNode) {
        return;
      }
      progressFeedbackNode.textContent = message;
      if (!message) {
        progressFeedbackNode.removeAttribute("data-state");
        return;
      }
      if (tone) {
        progressFeedbackNode.setAttribute("data-state", tone);
      } else {
        progressFeedbackNode.removeAttribute("data-state");
      }
    }

    function hydrateSavedProgress() {
      if (!resumeWrapper) {
        storedEntry = null;
        return;
      }
      if (!storage || !activeUser?.id) {
        storedEntry = null;
        resumeWrapper.classList.add("hidden");
        return;
      }
      const entries = storage.loadTestProgress(activeUser.id);
      storedEntry = entries.find((entry) => entry.id === TEST_ID && entry.status === "paused") || null;
      if (!storedEntry) {
        resumeWrapper.classList.add("hidden");
        return;
      }
      resumeWrapper.classList.remove("hidden");
      if (resumeText) {
        resumeText.textContent = formatResumeMessage(storedEntry);
      }
    }

    function handlePause() {
      if (!storage || !activeUser?.id) {
        setPauseFeedback("Inicia sesión para guardar tu avance.", "error");
        return;
      }
      if (currentIndex >= QUIZ_DATA.length) {
        setPauseFeedback("El test ya finalizó, guarda tu resultado.", "info");
        return;
      }
      if (currentIndex === 0) {
        setPauseFeedback("Responde al menos una afirmación antes de pausar.", "info");
        return;
      }

      const entry = buildPauseEntry(currentIndex, QUIZ_DATA.length);
      storage.saveTestProgress(activeUser.id, entry);
      storedEntry = entry;
      hydrateSavedProgress();
      setPauseFeedback("Guardamos tu avance por 7 días.", "success");
      showStep("welcome");
    }

    function buildPauseEntry(answered, total) {
      const now = new Date();
      const percentage = total ? Math.round((answered / total) * 100) : 0;
      return {
        id: TEST_ID,
        title: TEST_TITLE,
        type: "quiz_adult",
        status: "paused",
        progress: {
          percentage,
          answered,
          total,
          currentIndex: answered,
          scores: { ...scores }
        },
        updatedAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
      };
    }

    function resumeFromEntry(entry, options = {}) {
      if (!entry) {
        return;
      }
      const silent = Boolean(options.silent);
      storedEntry = entry;
      scores = { ...INITIAL_SCORES, ...(entry.progress?.scores || {}) };
      currentIndex = Number(entry.progress?.currentIndex ?? entry.progress?.answered ?? 0);
      latestResults = null;
      showStep("quiz");
      renderQuestion();
      if (!silent) {
        setPauseFeedback("Continuamos justo donde lo dejaste.", "info");
      }
    }

    function shouldAutoResume() {
      const params = new URLSearchParams(window.location.search);
      return params.get("resume") === TEST_ID;
    }

    function consumeResumeParam() {
      const url = new URL(window.location.href);
      if (!url.searchParams.has("resume")) {
        return;
      }
      url.searchParams.delete("resume");
      const search = url.searchParams.toString();
      const next = url.pathname + (search ? `?${search}` : "") + (url.hash || "");
      window.history.replaceState(null, "", next);
    }

    function formatResumeMessage(entry) {
      const percent = entry.progress?.percentage != null ? Math.round(entry.progress.percentage) : 0;
      const parts = [`Progreso guardado (${percent}% completado).`];
      const expiry = formatExpiry(entry.expiresAt);
      if (expiry) {
        parts.push(`Disponible hasta ${expiry}.`);
      }
      return parts.join(" ");
    }

    function formatExpiry(isoString) {
      if (!isoString) {
        return "";
      }
      const date = new Date(isoString);
      if (Number.isNaN(date.getTime())) {
        return "";
      }
      return date.toLocaleDateString("es-ES", {
        day: "numeric",
        month: "short"
      });
    }

    startButton?.addEventListener("click", () => {
      showStep("quiz");
      renderQuestion();
      resumeWrapper?.classList.add("hidden");
      setPauseFeedback("");
    });

    identifyButton?.addEventListener("click", () => handleAnswer(true));
    skipButton?.addEventListener("click", () => handleAnswer(false));

    repeatButton?.addEventListener("click", () => {
      resetQuiz();
      resumeWrapper?.classList.add("hidden");
      setPauseFeedback("");
    });

    pauseButton?.addEventListener("click", () => {
      handlePause();
    });

    resumeAction?.addEventListener("click", () => {
      if (!storedEntry) {
        setPauseFeedback("No hay progreso guardado para reanudar.", "info");
        return;
      }
      resumeWrapper?.classList.add("hidden");
      resumeFromEntry(storedEntry);
      consumeResumeParam();
    });

    resumeClear?.addEventListener("click", () => {
      if (!storage || !activeUser?.id || !storedEntry) {
        setPauseFeedback("No encontramos un guardado activo.", "info");
        return;
      }
      storage.removeTestProgress(activeUser.id, TEST_ID);
      storedEntry = null;
      hydrateSavedProgress();
      setPauseFeedback("Progreso guardado eliminado.", "info");
    });

    saveButton?.addEventListener("click", () => {
      if (!latestResults) {
        setFeedback("Completa el test para guardar tus resultados.", "error");
        return;
      }
      if (!storage || !activeUser?.id) {
        setFeedback("Inicia sesión como adulto para guardar en tu perfil.", "error");
        return;
      }

      try {
        const persisted = storage.findUserById(activeUser.id);
        if (!persisted) {
          setFeedback("No encontramos tu perfil completo.", "error");
          return;
        }

        const recommendation = RECOMMENDATIONS[latestResults.mainPower] || null;
        persisted.interestProfile = latestResults;
        persisted.recommendedCareers = recommendation ? [...recommendation.careers] : [];
        persisted.updatedAt = latestResults.completedAt;
        storage.upsertUser(persisted);
        storage.syncActiveUser(persisted);
        storage.saveTestProgress(activeUser.id, {
          id: TEST_ID,
          title: TEST_TITLE,
          type: "quiz_adult",
          status: "completed",
          progress: {
            percentage: 100,
            answered: QUIZ_DATA.length,
            total: QUIZ_DATA.length
          },
          result: latestResults,
          updatedAt: latestResults.completedAt
        });
        setFeedback("Resultado guardado en tu perfil.", "success");
      } catch (error) {
        console.warn("No se pudo guardar el autodiagnóstico", error);
        setFeedback("Ocurrió un error al guardar. Inténtalo más tarde.", "error");
      }
    });

    resetQuiz();

    const autoResume = shouldAutoResume();
    if (autoResume && storedEntry) {
      resumeWrapper?.classList.add("hidden");
      resumeFromEntry(storedEntry, { silent: true });
      consumeResumeParam();
    }
  });
})();
